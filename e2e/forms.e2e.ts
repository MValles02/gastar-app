import { expect, test, type Locator, type Page } from '@playwright/test';
import { es } from '../src/lib/copy/es';
import {
	cleanupAfterEach,
	deleteRows,
	gotoHydrated,
	idByName,
	OTHER_EMAIL,
	pick,
	pickerOffers,
	post,
	save,
	SEED_EMAIL,
	setArchived,
	signedInAs,
	withDb
} from './helpers';

// Runs as otro so the demo user's totals stay untouched; created accounts are removed after each test.
test.use(signedInAs(OTHER_EMAIL));

const unique = cleanupAfterEach(OTHER_EMAIL);

/** Creates an account in the new-account drawer (it closes on /accounts). Returns the detail URL. */
async function createAccountVia(page: Page, name: string, balance?: string) {
	await gotoHydrated(page, '/accounts/new');
	await page.getByLabel('Nombre').fill(name);
	if (balance) await page.getByLabel('Saldo inicial').fill(balance);
	await page.getByRole('button', { name: es.accounts.create, exact: true }).click();
	await expect(page.getByRole('dialog')).toBeHidden();
	await expect(page).toHaveURL(/\/accounts$/);
	return `/accounts/${await idByName('financial_accounts', OTHER_EMAIL, name)}`;
}

test('an account edit saves with Guardar, closes the drawer and survives a reload', async ({
	page
}) => {
	const name = unique('Forms', 'financial_accounts');
	const url = await createAccountVia(page, name);
	await gotoHydrated(page, url);
	const dialog = page.getByRole('dialog');
	await expect(dialog.getByLabel('Nombre')).toHaveValue(name);
	await dialog.getByLabel('Nombre').fill(`${name} 2`);
	await save(dialog).click();
	await expect(dialog).toBeHidden();
	await expect(page.getByText('Guardado.', { exact: true })).toBeVisible();
	await expect(page.getByRole('link', { name: new RegExp(`${name} 2`) })).toBeVisible();
	await gotoHydrated(page, url);
	await expect(dialog.getByLabel('Nombre')).toHaveValue(`${name} 2`);
});

test.describe('as the demo user', () => {
	test.use(signedInAs(SEED_EMAIL));

	test('an account with movements opens as a sheet without Eliminar and a crafted delete is rejected', async ({
		page
	}) => {
		await gotoHydrated(page, '/accounts');
		const row = page.getByRole('link', { name: /Efectivo/ }).first();
		const href = (await row.getAttribute('href'))!;
		await row.click();
		const sheet = page.getByRole('dialog');
		await expect(sheet.getByRole('button', { name: es.lifecycle.archive })).toBeVisible();
		await expect(sheet.getByRole('button', { name: es.ui.delete })).toHaveCount(0);
		await expect(page).toHaveURL(/\/accounts$/);
		expect((await (await post(page, `${href}?/delete`, {}, true)).json()).type).toBe('failure');
	});
});

test('an account without movements can be archived or deleted', async ({ page }) => {
	const name = unique('Forms acciones', 'financial_accounts');
	const url = await createAccountVia(page, name);

	await gotoHydrated(page, url);
	await expect(page.getByRole('button', { name: es.lifecycle.archive })).toBeVisible();
	await page.getByRole('button', { name: es.ui.delete }).click();
	await page.getByRole('alertdialog').getByRole('button', { name: es.ui.delete }).click();
	await expect(page).toHaveURL(/\/accounts$/);
	await expect(page.getByRole('link', { name: new RegExp(name) })).toHaveCount(0);
});

test('Ajustar saldo adds one outcome for the difference and the open detail shows the new balance', async ({
	page
}) => {
	const name = unique('Forms ajuste', 'financial_accounts');
	const url = await createAccountVia(page, name, '10000');
	const id = url.split('/').pop()!;
	await gotoHydrated(page, url);
	const detail = page.getByRole('dialog', { name });
	try {
		await detail.getByRole('button', { name: es.accounts.adjust.title }).click();
		const panel = page.getByRole('dialog', { name: es.accounts.adjust.title });
		await panel.getByLabel(es.ui.amount).fill('6500');
		await expect(panel.getByText(es.accounts.adjust.outcome('$3.500'))).toBeVisible();
		await pick(page, 'Categoría', 'Ajena');
		await save(panel).click();
		await expect(panel).toBeHidden();
		await expect(detail.locator('.amount')).toHaveText('$6.500');

		// The same form again finds no difference: nothing is added.
		const categoryId = await idByName('categories', OTHER_EMAIL, 'Ajena');
		const again = await post(page, `${url}?/adjust`, { amount: '6.500', categoryId }, true);
		expect((await again.json()).type).toBe('failure');
		const rows = await withDb(
			(sql) => sql`select type, amount::int, description from movements where account_id = ${id}`
		);
		expect([...rows]).toEqual([
			{ type: 'outcome', amount: 3_500_00, description: es.accounts.adjust.description }
		]);
	} finally {
		await deleteRows('movements', OTHER_EMAIL, es.accounts.adjust.description);
	}
});

test('archiving an account hides it from the new-movement picker and Desarchivar brings it back', async ({
	page
}) => {
	const name = unique('Forms archivo', 'financial_accounts');
	const url = await createAccountVia(page, name, '1234');
	expect(await pickerOffers(page, 'Cuenta', name)).toBe(1);

	await setArchived(page, url, true);
	await expect(page.getByText(es.accounts.archivedNote)).toBeVisible();
	await expect(page).toHaveURL(/\/accounts$/);
	expect(await pickerOffers(page, 'Cuenta', name)).toBe(0);
	// Archived accounts stay listed and still count in the group total (Inicio's Saldo total). One page snapshot,
	// so other workers moving this user's balances cannot skew the comparison.
	await page.goto('/accounts?archived=1');
	const group = page.locator('section[aria-labelledby="group-ARS"]');
	const rows = group.locator('a:has(.amount)');
	const cents = async (l: Locator) =>
		Math.round(
			Number(
				(await l.innerText())
					.replace('\u2212', '-')
					.replace(/\./g, '')
					.replace(',', '.')
					.replace(/[^\d.-]/g, '')
			) * 100
		);
	const mine = rows.filter({ hasText: name });
	await expect(mine).toHaveCount(1);
	expect(await cents(mine.locator('.amount'))).toBe(123400);
	let sum = 0;
	for (const amount of await rows.locator('.amount').all()) sum += await cents(amount);
	expect(await cents(group.locator('.group-total'))).toBe(sum);
	await setArchived(page, url, false);
	expect(await pickerOffers(page, 'Cuenta', name)).toBe(1);
});
