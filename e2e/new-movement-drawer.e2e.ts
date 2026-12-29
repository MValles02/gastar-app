// "Nuevo movimiento" as a drawer opened from the + button over the current screen. Runs as `otro`.
import { expect, test, type Page } from '@playwright/test';
import { es } from '../src/lib/copy/es';
import {
	cleanupAfterEach,
	findMovements,
	OTHER_EMAIL,
	PHONE,
	pick,
	save,
	setCurrencyCookie,
	toast,
	signedInAs,
	gotoHydrated
} from './helpers';

test.use({ viewport: PHONE, ...signedInAs(OTHER_EMAIL) });

const unique = cleanupAfterEach(OTHER_EMAIL);

const drawer = (page: Page) => page.getByRole('dialog', { name: 'Nuevo movimiento' });

async function open(page: Page, from = '/plan') {
	await gotoHydrated(page, from);
	await page
		.getByRole('navigation', { name: 'Navegación principal' })
		.getByRole('link', { name: 'Nuevo movimiento' })
		.click();
	await expect(drawer(page)).toBeVisible();
}

async function fill(page: Page, description: string) {
	await page.locator('input[name="amount"]').fill('1');
	await page.locator('input[name="description"]').fill(description);
}

test('Cuenta comes preselected and the movement is saved to that account', async ({ page }) => {
	const description = unique('Preseleccion');
	// The default is the first account in the selected currency. movement-detail.e2e.ts creates and deletes
	// ARS accounts for `otro`, so pin USD, where the only account is the seeded one.
	await setCurrencyCookie(page, 'USD');
	await open(page);
	const account = drawer(page).getByRole('button', { name: /^Cuenta/ });
	await expect(account).not.toContainText('Elegir');
	const name = (await account.innerText()).replace(/^Cuentas*/, '').trim();
	await fill(page, description);
	await pick(page, 'Categoría', 'Ajena');
	await save(drawer(page)).click();
	await expect(toast(page)).toBeVisible();
	const [href] = await findMovements(page, description);
	await page.goto(href);
	await expect(page.getByRole('button', { name: `Cuenta ${name}` })).toBeVisible();

	// Saved from Movimientos: the drawer closes and the list behind it shows the new movement.
	const listed = unique('Listado');
	await open(page, '/movements');
	await fill(page, listed);
	await pick(page, 'Categoría', 'Ajena');
	await save(drawer(page)).click();
	await expect(drawer(page)).toBeHidden();
	await expect(page.getByText(listed)).toBeVisible();
});

test('closing with unsaved changes asks first, by the X and by going back; without changes it closes', async ({
	page
}) => {
	const ask = page.getByRole('alertdialog', { name: es.ui.discard.title });
	const keep = ask.getByRole('button', { name: es.ui.discard.keep });
	const close = drawer(page).getByRole('button', { name: es.ui.close });
	const text = drawer(page).locator('input[name="description"]');

	await open(page);
	await close.click();
	await expect(drawer(page)).toBeHidden();
	await expect(ask).toBeHidden();

	await open(page);
	await fill(page, 'Sin guardar');
	await close.click();
	await keep.click();
	await expect(ask).toBeHidden();
	await expect(text).toHaveValue('Sin guardar');

	// Twice: the first one must leave the history as it was.
	for (let i = 0; i < 2; i++) {
		await page.evaluate(() => history.back());
		await expect(ask).toBeVisible();
		if (i === 0) await keep.click();
		await expect(text).toHaveValue('Sin guardar');
	}
	await ask.getByRole('button', { name: es.ui.discard.confirm }).click();
	await expect(drawer(page)).toBeHidden();
	await expect(page).toHaveURL(/\/plan$/);
});
