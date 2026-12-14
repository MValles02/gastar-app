import { expect, test, type Page } from '@playwright/test';
import { es } from '../src/lib/copy/es';
import {
	fillMovement,
	fillRule,
	newUser,
	OTHER_EMAIL,
	pathOf,
	SEED_PASSWORD,
	signedInAs,
	SIGNED_OUT,
	submitLogin,
	gotoHydrated
} from './helpers';

// One user for the account tests, signed in through the form by each test. Serial because change-password
// changes the credentials and delete-account (last) removes the user.
test.describe('account changes', () => {
	test.describe.configure({ mode: 'serial' });
	test.use(SIGNED_OUT);
	let email = '';
	let current = SEED_PASSWORD;

	test.beforeAll(async () => {
		email = (await newUser('profile', 'Nombre Viejo')).email;
	});

	const signIn = async (page: Page) => {
		await submitLogin(page, email, current);
		await expect(page).toHaveURL(/\/$/);
	};

	test('name saves trimmed from its drawer', async ({ page }) => {
		await signIn(page);

		const row = page.getByRole('button', { name: /^Nombre/ });
		const stored = async (name: string) => {
			await gotoHydrated(page, '/profile');
			await expect(row).toContainText(name);
		};
		const edit = async (value: string) => {
			await row.click();
			await page.getByRole('textbox', { name: 'Nombre' }).fill(value);
			await page.getByRole('button', { name: 'Guardar', exact: true }).click();
		};

		await stored('Nombre Viejo');

		await edit('  Nombre Nuevo  ');
		await expect(page.getByRole('dialog')).toHaveCount(0);
		await stored('Nombre Nuevo');
	});

	test('change password revokes other sessions and keeps this one', async ({ page, browser }) => {
		const newPassword = 'e2e-new-pass-5678';
		await signIn(page);

		const other = await browser.newContext();
		const pageB = await other.newPage();
		await submitLogin(pageB, email, current);
		await expect(pageB).toHaveURL(/\/$/);

		// The direct URL opens the same drawer over Perfil: same form and server errors.
		await gotoHydrated(page, '/profile/password');
		await page.locator('#current-password').fill('incorrecta-123');
		await page.locator('#new-password').fill(newPassword);
		await page.getByRole('button', { name: 'Guardar', exact: true }).click();
		await expect(page.getByText('La contraseña actual no es correcta.')).toBeVisible();

		// Leave through Inicio: a reload of an entry that holds an open drawer drops it (shallow state is not restored).
		await gotoHydrated(page, '/');
		await gotoHydrated(page, '/profile');
		await page.getByRole('link', { name: 'Contraseña' }).click();
		const drawer = page.getByRole('dialog', { name: es.profile.password.title });
		await expect(page).toHaveURL(/\/profile$/);
		const save = drawer.getByRole('button', { name: 'Guardar', exact: true });

		await drawer.locator('#current-password').fill(current);
		await drawer.locator('#new-password').fill('corta');
		await save.click();
		await expect(
			drawer.getByText(es.common.fields.passwordMin, { exact: true }).first()
		).toBeVisible();

		await drawer.locator('#new-password').fill(newPassword);
		await save.click();
		await expect(drawer).toBeHidden();
		await expect(page).toHaveURL(/\/profile$/);
		await page.goto('/');
		await expect(page).toHaveURL(/\/$/);

		await pageB.goto('/');
		await expect(pageB).toHaveURL(/\/login/);
		await other.close();

		await page.context().clearCookies();
		await submitLogin(page, email, current);
		await expect(page.getByText(es.auth.login.badCredentials)).toBeVisible();
		await submitLogin(page, email, newPassword);
		await expect(page).toHaveURL(/\/$/);
		current = newPassword;
	});

	test('delete account removes the user and all their data', async ({ page, browser }) => {
		await signIn(page);

		// Data in every table with a user FK that a fresh user can create cheaply.
		await gotoHydrated(page, '/accounts/new');
		await page.getByLabel('Nombre').fill('Cuenta borrar');
		await page.getByLabel('Saldo inicial').fill('1.000');
		await page.getByRole('button', { name: es.accounts.create, exact: true }).click();
		await expect(page.getByRole('dialog')).toBeHidden();
		await expect(page).toHaveURL(/\/accounts$/);
		await gotoHydrated(page, '/categories/new');
		await page.locator('input[name="name"]').fill('Categoria borrar');
		await page.getByRole('button', { name: 'Guardar', exact: true }).click();
		await expect(page.getByRole('dialog')).toBeHidden();
		await expect(page).toHaveURL(/\/categories$/);
		await fillMovement(page, {
			type: 'Gasto',
			amount: '100',
			description: 'Mov borrar',
			account: 'Cuenta borrar',
			category: 'Categoria borrar'
		});
		await page.getByRole('button', { name: 'Guardar', exact: true }).click();
		await expect(page.getByText('Movimiento guardado.')).toBeVisible();
		await fillRule(page, {
			description: 'Regla borrar',
			amount: '50',
			day: '5',
			account: 'Cuenta borrar',
			category: 'Categoria borrar'
		});
		await page.getByRole('button', { name: 'Guardar', exact: true }).click();
		await expect(page.getByRole('dialog')).toBeHidden();
		await expect(page).toHaveURL(/\/plan/);

		await gotoHydrated(page, '/profile');
		await page.getByRole('link', { name: es.profile.delete.action }).click();
		const drawer = page.getByRole('dialog', { name: es.profile.delete.title });
		await expect(page).toHaveURL(/\/profile$/);
		await drawer.locator('#delete-password').fill('incorrecta-123');
		await drawer.getByRole('button', { name: es.profile.delete.action }).click();
		await expect(drawer.getByText('La contraseña no es correcta.')).toBeVisible();

		await drawer.locator('#delete-password').fill(current);
		await drawer.getByRole('button', { name: es.profile.delete.action }).click();
		await expect(page).toHaveURL(/\/login/);

		await page.goto('/');
		await expect(page).toHaveURL(/\/login/);
		await submitLogin(page, email, current);
		await expect(page.getByText(es.auth.login.badCredentials)).toBeVisible();

		// Deleting one user leaves the other users' data intact.
		const other = await browser.newPage(signedInAs(OTHER_EMAIL));
		await other.goto('/accounts');
		const otherAccount = other.getByRole('link', { name: /Otra cuenta pesos/ });
		await expect(otherAccount).toBeVisible();
		await other.goto(await pathOf(otherAccount));
		await expect(other.locator('main')).toContainText('Otra cuenta pesos');
		await other.goto('/categories');
		await expect(other.getByRole('link', { name: /Ajena/ })).toBeVisible();
		await other.close();
	});
});
