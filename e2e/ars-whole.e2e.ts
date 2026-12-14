import { expect, test, type Page } from '@playwright/test';
import { es } from '../src/lib/copy/es';
import {
	deleteRows,
	fillMovement,
	fillRate,
	gotoHydrated,
	insert,
	OTHER_EMAIL,
	save,
	signedInAs,
	unique,
	userId,
	WHOLE_PESOS_ERROR
} from './helpers';

// Runs as otro, with every write dated in the past so no month total moves.
test.use(signedInAs(OTHER_EMAIL));

const created: string[] = [];
const createdAccounts: string[] = [];

test.afterEach(async () => {
	for (const prefix of created.splice(0)) await deleteRows('movements', OTHER_EMAIL, prefix);
	for (const name of createdAccounts.splice(0))
		await deleteRows('financial_accounts', OTHER_EMAIL, name);
});

const openDetail = async (page: Page, desc: string, currency: 'ARS' | 'USD' = 'ARS') => {
	await page.goto(`/movements?q=${encodeURIComponent(desc)}&currency=${currency}&all=1`);
	await page.getByText(desc).click();
	const drawer = page.getByRole('dialog');
	await expect(drawer).toBeVisible();
	return drawer;
};

test('USD keeps its cents', async ({ page }) => {
	const desc = unique(created, 'USD centavos');
	await fillMovement(page, {
		type: 'Ingreso',
		amount: '12,34',
		date: '2024-02-29',
		description: desc,
		account: 'Otra cuenta',
		category: 'Ajena'
	});
	await save(page).click();
	await expect(page.getByText('Movimiento guardado.')).toBeVisible();
	const drawer = await openDetail(page, desc, 'USD');
	await expect(drawer.locator('input[name="amount"]')).toHaveValue('12,34');
});

test('an ARS whole amount shows without decimals in the list, the detail and the balance', async ({
	page
}) => {
	const account = unique(createdAccounts, 'ARS entera');
	const [owner_id, currency, icon, color] = [await userId(OTHER_EMAIL), 'ARS', 'bank', 'green'];
	await insert('financial_accounts', [
		{ owner_id, name: account, currency, initial_balance: 1_000_000, icon, color }
	]);
	const desc = unique(created, 'ARS entero');
	await fillMovement(page, {
		type: 'Gasto',
		amount: '1500',
		date: '2024-02-29',
		description: desc,
		account,
		category: 'Ajena'
	});
	await save(page).click();
	await expect(page.getByText('Movimiento guardado.')).toBeVisible();

	await page.goto(`/movements?q=${encodeURIComponent(desc)}&all=1`);
	const row = page.locator('a', { hasText: desc });
	await expect(row).toContainText('-$1.500');
	await row.click();
	await expect(page.getByRole('dialog').locator('input[name="amount"]')).toHaveValue('1.500');

	await page.goto('/accounts');
	await expect(page.locator('[role="listitem"]', { hasText: account })).toContainText('$8.500');
});

test('a USD to ARS transfer rejects a non-whole rate and saves a whole one', async ({ page }) => {
	const desc = unique(created, 'Transferencia entera');
	await fillMovement(page, {
		type: 'Transferencia',
		amount: '10,01',
		date: '2024-02-29',
		description: desc,
		account: 'Otra cuenta',
		destination: 'Otra cuenta pesos'
	});
	await expect(page.getByRole('button', { name: /^Categoría/ })).toHaveCount(0);
	const dest = page.getByRole('listitem').filter({ hasText: 'En destino' });
	await expect(dest).toContainText('—');
	await fillRate(page, '1234,5');
	await save(page).click();
	await expect(page.getByText(/en pesos enteros y mayor a cero/)).toBeVisible();
	await expect(page.getByRole('dialog', { name: 'Nuevo movimiento' })).toBeVisible();
	await expect(page).toHaveURL(/\/$/);

	await fillRate(page, '1234');
	await expect(dest).toContainText('$12.352');
	await save(page).click();
	await expect(page.getByText('Movimiento guardado.')).toBeVisible();
	const drawer = await openDetail(page, desc, 'USD');
	await expect(drawer.getByRole('listitem').filter({ hasText: 'En destino' })).toContainText(
		'$12.352'
	);
});

test('account initial balance: ARS whole only and USD keeps cents', async ({ page }) => {
	const create = async (name: string, currency: 'ARS' | 'USD', balance: string) => {
		await gotoHydrated(page, '/accounts/new');
		await page.getByLabel('Nombre').fill(name);
		await page.getByRole('radio', { name: currency === 'ARS' ? 'Pesos' : 'Dólares' }).check();
		await page.getByLabel('Saldo inicial').fill(balance);
		await page.getByRole('button', { name: es.accounts.create, exact: true }).click();
	};

	await create(unique(createdAccounts, 'ARS cuenta'), 'ARS', '100,50');
	await expect(page.getByText(WHOLE_PESOS_ERROR)).toBeVisible();
	await expect(page.getByLabel('Saldo inicial')).toHaveValue('100,50');
	await expect(page.getByRole('dialog')).toBeVisible();
	await expect(page).toHaveURL(/\/accounts$/);

	await create(unique(createdAccounts, 'USD cuenta'), 'USD', '100,50');
	await expect(page.getByRole('dialog')).toBeHidden();
	await expect(page).toHaveURL(/\/accounts$/);
});
