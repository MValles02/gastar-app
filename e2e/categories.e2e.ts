import { expect, test } from '@playwright/test';
import { es } from '../src/lib/copy/es';
import {
	dayStart,
	deleteRows,
	gotoHydrated,
	idByName,
	insert,
	OTHER_EMAIL,
	post,
	save,
	signedInAs,
	todayInAppTz,
	userId
} from './helpers';

// Runs as otro: movements on the demo user would race the Inicio/Reportes month totals.
test.use(signedInAs(OTHER_EMAIL));

const LOCKED = es.categories.errors.kindLocked;
const stamp = `${Date.now()}`;

test.afterEach(async () => {
	await deleteRows('movements', OTHER_EMAIL, stamp);
	await deleteRows('categories', OTHER_EMAIL, stamp);
});

/** Inserts otro's categories named `names` (of `kind`, null = Ambos); returns their detail paths. */
async function categories(names: string[], kind: 'outcome' | null = null) {
	const user_id = await userId(OTHER_EMAIL);
	const rows = names.map((name) => ({ user_id, name, kind, color: 'blue', icon: 'tag' }));
	return (await insert('categories', rows)).map((id) => `/categories/${id}`);
}

/** Inserts otro's outcomes of today in the category at `path`: [account name, amount in minor units]. */
async function outcomes(path: string, ...spent: [string, number][]) {
	const user_id = await userId(OTHER_EMAIL);
	const rows = [];
	for (const [account, amount] of spent)
		rows.push({
			user_id,
			type: 'outcome',
			amount,
			description: `Gasto ${stamp}`,
			account_id: await idByName('financial_accounts', OTHER_EMAIL, account),
			category_id: path.split('/').pop()!,
			occurred_at: dayStart(todayInAppTz())
		});
	await insert('movements', rows);
}

test('rows show the month total and Ambas stacks ARS over USD', async ({ page }) => {
	const [name, empty] = [`Cat totales ${stamp}`, `Cat vacía ${stamp}`];
	const [href] = await categories([name, empty]);
	await outcomes(href, ['Otra cuenta pesos', 1_000_00], ['Otra cuenta', 10_00]);

	const row = (n: string) => page.locator('[role="listitem"]').filter({ hasText: n });

	await page.goto('/categories');
	await expect(row(name)).toContainText('$1.000');
	await expect(row(name)).not.toContainText('US$');
	await expect(row(empty)).toContainText('$0');

	await page.goto('/categories?currency=USD');
	await expect(row(name)).toContainText('US$10,00');
	await expect(row(empty)).toContainText('US$0,00');

	await page.goto('/categories?currency=both');
	await expect(row(name)).toContainText(/\$1\.000[\s\S]*US\$10,00/);
	await expect(page.getByRole('button', { name: /^Filtros/ })).toContainText('1');
});

test('a category with movements can only widen to Ambos, also server-side; Guardar keeps the change', async ({
	page
}) => {
	const name = `Cat tipo ${stamp}`;
	const [href] = await categories([name], 'outcome');
	await outcomes(href, ['Otra cuenta pesos', 100_00]);

	await gotoHydrated(page, href);
	const dialog = page.getByRole('dialog');
	const kind = (label: string) => dialog.getByRole('radio', { name: label, exact: true });
	await expect(kind('Ingresos')).toBeDisabled();
	await expect(kind('Gastos')).toBeEnabled();
	await expect(kind('Ambos')).toBeEnabled();

	const form = { name, icon: 'tag', color: 'green', kind: 'income' };
	const body = await (await post(page, `${href}?/update`, form, true)).json();
	expect(body.type).toBe('failure');
	expect(body.data).toContain(LOCKED);

	await kind('Ambos').click();
	await save(dialog).click();
	await expect(dialog).toBeHidden();
	await gotoHydrated(page, href);
	await expect(kind('Ambos')).toBeChecked();
});

test('archiving a category hides it from the new-movement picker and Desarchivar brings it back', async ({
	page
}) => {
	const name = `Cat archivo ${stamp}`;
	const [href] = await categories([name]);
	/** How many times the new-movement category picker offers the category. */
	const offered = async () => {
		await gotoHydrated(page, '/movements/new');
		await page.getByRole('button', { name: /^Categoría/ }).click();
		const dialog = page.getByRole('dialog').last();
		await expect(dialog).toBeVisible();
		return dialog.getByText(name, { exact: true }).count();
	};
	expect(await offered()).toBe(1);

	await gotoHydrated(page, href);
	await page.getByRole('button', { name: 'Archivar' }).click();
	await page.getByRole('alertdialog').getByRole('button', { name: 'Archivar' }).click();
	await expect(page.getByRole('button', { name: 'Desarchivar' })).toBeVisible();
	expect(await offered()).toBe(0);

	await gotoHydrated(page, href);
	await page.getByRole('button', { name: 'Desarchivar' }).click();
	await expect(page.getByRole('button', { name: 'Archivar', exact: true })).toBeVisible();
	expect(await offered()).toBe(1);
});
