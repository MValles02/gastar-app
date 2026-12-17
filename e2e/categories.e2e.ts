import { expect, test } from '@playwright/test';
import { es } from '../src/lib/copy/es';
import {
	cleanupAfterEach,
	dayStart,
	gotoHydrated,
	idByName,
	insert,
	OTHER_EMAIL,
	pickerOffers,
	post,
	save,
	setArchived,
	signedInAs,
	todayInAppTz,
	userId,
	withDb
} from './helpers';

// Runs as otro: movements on the demo user would race the Inicio/Reportes month totals.
test.use(signedInAs(OTHER_EMAIL));

const unique = cleanupAfterEach(OTHER_EMAIL);

type Category = { name: string; href: string };

/** Inserts otro's categories `unique(prefix)` (of `kind`, null = Ambos); their movements go with them. */
async function categories(prefixes: string[], kind: 'income' | 'outcome' | null = null) {
	const user_id = await userId(OTHER_EMAIL);
	const names = prefixes.map((p) => unique(p, 'movements', 'categories'));
	const rows = names.map((name) => ({ user_id, name, kind, color: 'blue', icon: 'tag' }));
	const ids = await insert('categories', rows);
	return names.map((name, i): Category => ({ name, href: `/categories/${ids[i]}` }));
}

/** Inserts otro's outcomes of today in `category`: [account name, amount in minor units]. */
async function outcomes(category: Category, ...spent: [string, number][]) {
	const user_id = await userId(OTHER_EMAIL);
	const rows = [];
	for (const [account, amount] of spent)
		rows.push({
			user_id,
			type: 'outcome',
			amount,
			description: `Gasto ${category.name}`,
			account_id: await idByName('financial_accounts', OTHER_EMAIL, account),
			category_id: category.href.split('/').pop()!,
			occurred_at: dayStart(todayInAppTz())
		});
	await insert('movements', rows);
}

test('rows show the month total and Ambas stacks ARS over USD', async ({ page }) => {
	const [spent, empty] = await categories(['Cat totales', 'Cat vacía']);
	await outcomes(spent, ['Otra cuenta pesos', 1_000_00], ['Otra cuenta', 10_00]);

	const row = (c: Category) => page.locator('[role="listitem"]').filter({ hasText: c.name });

	await page.goto('/categories');
	await expect(row(spent)).toContainText('$1.000');
	await expect(row(spent)).not.toContainText('US$');
	await expect(row(empty)).toContainText('$0');

	await page.goto('/categories?currency=USD');
	await expect(row(spent)).toContainText('US$10,00');
	await expect(row(empty)).toContainText('US$0,00');

	await page.goto('/categories?currency=both');
	await expect(row(spent)).toContainText(/\$1\.000[\s\S]*US\$10,00/);
	await expect(page.getByRole('button', { name: /^Filtros/ })).toContainText('1');
});

test('creating a category without an icon is rejected', async ({ page }) => {
	const name = unique('Sin icono', 'categories');
	const res = await post(page, '/categories/new', { name, color: 'green', kind: '' }, true);
	const body = await res.json();
	expect(body.type).toBe('failure');
	expect(body.data).toContain(es.common.fields.pickIcon);

	const rows = await withDb((sql) => sql`select id from categories where name = ${name}`);
	expect(rows).toHaveLength(0);
});

test('a category with movements can only widen to Ambos, also server-side; Guardar keeps the change', async ({
	page
}) => {
	const [category] = await categories(['Cat tipo'], 'outcome');
	await outcomes(category, ['Otra cuenta pesos', 100_00]);
	const { name, href } = category;

	await gotoHydrated(page, href);
	const dialog = page.getByRole('dialog');
	const kind = (label: string) => dialog.getByRole('radio', { name: label, exact: true });
	await expect(kind('Ingresos')).toBeDisabled();
	await expect(kind('Gastos')).toBeEnabled();
	await expect(kind('Ambos')).toBeEnabled();

	const form = { name, icon: 'tag', color: 'green', kind: 'income' };
	const body = await (await post(page, `${href}?/update`, form, true)).json();
	expect(body.type).toBe('failure');
	expect(body.data).toContain(es.categories.errors.kindLocked);

	await kind('Ambos').click();
	await save(dialog).click();
	await expect(dialog).toBeHidden();
	await gotoHydrated(page, href);
	await expect(kind('Ambos')).toBeChecked();
});

test('an income category is rejected for an expense and nothing is saved', async ({ page }) => {
	const [category] = await categories(['Cat ingreso'], 'income');
	const description = unique('Tipo cruzado');
	const form = {
		type: 'outcome',
		occurredAt: '2024-02-27',
		description,
		amount: '1',
		accountId: await idByName('financial_accounts', OTHER_EMAIL, 'Otra cuenta pesos'),
		categoryId: category.href.split('/').pop()!
	};
	const body = await (await post(page, '/movements/new', form, true)).json();
	expect(body.type).toBe('failure');
	expect(body.status).toBe(400);
	expect(body.data).toContain(es.movements.errors.kindMismatch.income);

	await page.goto(`/movements?q=${encodeURIComponent(description)}`);
	await expect(page.getByText(description)).toHaveCount(0);
});

test('archiving a category hides it from the new-movement picker and Desarchivar brings it back', async ({
	page
}) => {
	const [{ name, href }] = await categories(['Cat archivo']);
	expect(await pickerOffers(page, 'Categoría', name)).toBe(1);

	await setArchived(page, href, true);
	await expect(page.getByRole('button', { name: es.lifecycle.unarchive })).toBeVisible();
	expect(await pickerOffers(page, 'Categoría', name)).toBe(0);

	await setArchived(page, href, false);
	expect(await pickerOffers(page, 'Categoría', name)).toBe(1);
});
