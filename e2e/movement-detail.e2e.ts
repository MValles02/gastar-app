// A movement's drawer over the list: the movement form, prefilled; Guardar saves every change at
// once, closes the drawer and toasts "Guardado."; Eliminar always confirms. Runs as `otro` (the demo
// user's totals are read by other specs): each test inserts its own ARS accounts "<desc> A"/"<desc> B"
// and categories "<desc> C1"/"<desc> C2", plus a movement dated in the past, and removes them afterwards.
// A drawer URL loaded directly (notification, email, new tab) opens its parent screen with the drawer over it.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { es } from '../src/lib/copy/es';
import {
	cleanupAfterEach,
	dayStart,
	fillRate,
	gotoHydrated,
	insert,
	OTHER_EMAIL,
	pathOf,
	PHONE,
	pick,
	pickMovementDate,
	post,
	save,
	signedInAs,
	userId
} from './helpers';

test.use({ viewport: PHONE, ...signedInAs(OTHER_EMAIL) });

const unique = cleanupAfterEach(OTHER_EMAIL);

const fixture = { c1: '', c2: '', A: '', B: '' };

/**
 * Inserts this test's ARS accounts "<desc> A"/"<desc> B", categories "<desc> C1"/"<desc> C2" and a $1.000
 * movement (2023-03-27, a Monday): an outcome on A in C1, or a transfer from A to B. Returns its description.
 */
async function arrange(transfer = false) {
	const description = unique('Detalle', 'movements', 'categories', 'financial_accounts');
	const [user_id, color, icon] = [await userId(OTHER_EMAIL), 'blue', 'tag'];
	const [A, B] = await insert(
		'financial_accounts',
		['A', 'B'].map((s) => ({
			owner_id: user_id,
			name: `${description} ${s}`,
			currency: 'ARS',
			initial_balance: 0,
			icon,
			color
		}))
	);
	const [c1, c2] = await insert(
		'categories',
		['C1', 'C2'].map((s) => ({ user_id, name: `${description} ${s}`, color, icon }))
	);
	Object.assign(fixture, { c1, c2, A, B });
	await insert('movements', [
		{
			user_id,
			type: transfer ? 'transfer' : 'outcome',
			amount: 100_000,
			description,
			account_id: A,
			category_id: transfer ? null : c1,
			destination_account_id: transfer ? B : null,
			destination_amount: transfer ? 100_000 : null,
			occurred_at: dayStart('2023-03-27')
		}
	]);
	return description;
}

const listUrl = (description: string) => `/movements?q=${encodeURIComponent(description)}&all=1`;

/** The list row of `description`, behind or without the drawer (CSS: the modal hides it from roles). */
const rowOf = (page: Page, description: string) => page.locator('a', { hasText: description });

/** Opens the list filtered to `description` and taps its row: the detail drawer. */
async function openDrawer(page: Page, description: string) {
	await gotoHydrated(page, listUrl(description));
	await rowOf(page, description).click();
	const drawer = page.getByRole('dialog');
	await expect(drawer).toBeVisible();
	return drawer;
}

/** Guardar: the drawer closes over the refreshed list and toasts. */
async function saveDrawer(page: Page, drawer: Locator) {
	await save(drawer).click();
	await expect(drawer).toHaveCount(0);
	await expect(page.getByText('Guardado.', { exact: true })).toBeVisible();
}

test('Guardar saves description, amount, account, category and date at once', async ({ page }) => {
	const desc = await arrange();
	const drawer = await openDrawer(page, desc);
	await expect(drawer.locator('input[name="description"]')).toHaveValue(desc);
	await drawer.locator('input[name="description"]').fill(`${desc} nuevo`);
	await drawer.locator('input[name="amount"]').fill('2500');
	await pick(page, 'Cuenta', `${desc} B`);
	await pick(page, 'Categoría', `${desc} C2`);
	await pickMovementDate(page, '2023-03-28');
	await saveDrawer(page, drawer);

	const row = rowOf(page, `${desc} nuevo`);
	await expect(row).toContainText('$2.500');
	await expect(row).toContainText(`${desc} B`);
	await row.click();
	await expect(drawer.getByRole('button', { name: /^Categoría/ })).toContainText(`${desc} C2`);
	await expect(drawer.getByRole('button', { name: /^Fecha/ })).toContainText('mar 28 mar 2023');
});

test('a direct load of a movement URL opens it over /movements and closes back to it', async ({
	page
}) => {
	const desc = await arrange();
	await gotoHydrated(page, listUrl(desc));
	const href = await pathOf(rowOf(page, desc));

	await gotoHydrated(page, href);
	const drawer = page.getByRole('dialog');
	await expect(drawer.locator('input[name="description"]')).toHaveValue(desc);
	expect(new URL(page.url()).pathname).toBe('/movements');
	expect(new URL(page.url()).searchParams.has('drawer')).toBe(false);

	await page.keyboard.press('Escape');
	await expect(drawer).toHaveCount(0);
	expect(new URL(page.url()).pathname).toBe('/movements');
});

test('Eliminar confirms: Cancelar keeps the movement, Eliminar removes it for good', async ({
	page
}) => {
	const desc = await arrange();
	const drawer = await openDrawer(page, desc);
	const url = page.url();
	const remove = { name: es.ui.delete, exact: true };

	await drawer.getByRole('button', remove).click();
	const confirm = page.getByRole('alertdialog');
	await confirm.getByRole('button', { name: es.ui.cancel }).click();
	await expect(confirm).toBeHidden();
	await expect(drawer).toBeVisible();
	await expect(rowOf(page, desc)).toHaveCount(1);

	await drawer.getByRole('button', remove).click();
	await page.getByRole('alertdialog').getByRole('button', remove).click();
	await expect(drawer).toHaveCount(0);
	expect(page.url()).toBe(url);
	await expect(rowOf(page, desc)).toHaveCount(0);
	// Not undoable: no Deshacer toast.
	await expect(page.getByRole('button', { name: 'Deshacer' })).toHaveCount(0);
});

test('a cross-currency Hacia needs a Cotización and saves converted at it', async ({ page }) => {
	const desc = await arrange(true);
	const drawer = await openDrawer(page, desc);
	await pick(page, 'Hacia', 'Otra cuenta');
	await save(drawer).click();
	await expect(drawer.getByText(es.movements.errors.rate)).toBeVisible();
	await fillRate(page, '1000');
	await expect(drawer.getByRole('listitem').filter({ hasText: 'En destino' })).toContainText(
		'US$1,00'
	);
	await saveDrawer(page, drawer);
	await rowOf(page, desc).click();
	await expect(drawer.getByRole('button', { name: /^Hacia/ })).toContainText('Otra cuenta');
	await expect(drawer.getByRole('textbox', { name: 'Cotización' })).toHaveValue('1.000');
});

/** Archives an account or category of this test through its own action. */
async function archive(page: Page, path: string) {
	expect((await post(page, `${path}?/archive`)).ok()).toBe(true);
}

test('a movement keeps its own archived category and account on save; picking another archived one is rejected', async ({
	page
}) => {
	const desc = await arrange();
	await archive(page, `/categories/${fixture.c1}`);
	await archive(page, `/accounts/${fixture.A}`);
	const drawer = await openDrawer(page, desc);
	await drawer.locator('input[name="amount"]').fill('1500');
	await saveDrawer(page, drawer);
	await expect(rowOf(page, desc)).toContainText('$1.500');

	await archive(page, `/categories/${fixture.c2}`);
	await archive(page, `/accounts/${fixture.B}`);
	const href = await rowOf(page, desc).getAttribute('href');
	const update = async (form: Record<string, string>) => {
		const res = await post(
			page,
			`${href}?/update`,
			{
				type: 'outcome',
				amount: '1500',
				description: desc,
				accountId: fixture.A,
				categoryId: fixture.c1,
				occurredAt: '2023-03-27',
				...form
			},
			true
		);
		const body = await res.json();
		expect(body.type).toBe('failure');
		return body.data as string;
	};
	expect(await update({ categoryId: fixture.c2 })).toContain(es.movements.errors.archivedCategory);
	expect(await update({ accountId: fixture.B })).toContain(es.movements.errors.archivedAccount);
});
