// A category created from the new-movement drawer opens over it, comes back selected, and keeps what
// was typed. Runs as `otro` (the demo user's totals are read by other specs).
import { expect, test } from '@playwright/test';
import { es } from '../src/lib/copy/es';
import {
	deleteRows,
	gotoHydrated,
	OTHER_EMAIL,
	PHONE,
	pick,
	save,
	signedInAs,
	unique
} from './helpers';

test.use({ viewport: PHONE, ...signedInAs(OTHER_EMAIL) });

const created: string[] = [];
const categories: string[] = [];

test.afterEach(async () => {
	for (const prefix of created.splice(0)) await deleteRows('movements', OTHER_EMAIL, prefix);
	for (const name of categories.splice(0)) await deleteRows('categories', OTHER_EMAIL, name);
});

test('a category created inside the new-movement drawer is selected and the typed values stay', async ({
	page
}) => {
	const description = unique(created, 'Anidada');
	const category = unique(categories, 'Cat anidada');
	await gotoHydrated(page, '/movements/new');
	const drawer = page.getByRole('dialog', { name: es.ui.newMovement });
	await expect(drawer).toBeVisible();

	const amount = drawer.locator('input[name="amount"]');
	const text = drawer.locator('input[name="description"]');
	await amount.fill('1');
	await text.fill(description);
	await pick(page, 'Cuenta', 'Otra cuenta pesos');

	// "Nueva categoría" is the last row of the Categoría sheet and opens its form over the drawer.
	await drawer.getByRole('button', { name: es.ui.category }).click();
	await page.getByRole('dialog').last().getByText(es.categories.new, { exact: true }).click();
	const create = page.getByRole('dialog', { name: es.categories.new });
	await expect(create).toBeVisible();
	await create.locator('input[name="name"]').fill(category);
	await save(create).click();
	await expect(create).toBeHidden();

	await expect(drawer.getByRole('button', { name: es.ui.category })).toContainText(category);
	await expect(amount).toHaveValue('1');
	await expect(text).toHaveValue(description);

	await save(drawer).click();
	await expect(drawer).toBeHidden();
	await expect(page.locator('a[href^="/movements/"]', { hasText: description })).toContainText(
		category
	);
});
