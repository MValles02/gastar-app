import { expect, test, type Page } from '@playwright/test';
import { dayStart, insert, monthDay, newUser, setCurrencyCookie, signedInAs } from './helpers';

// One fresh user with known movements, so every figure is a literal.
// This month: income $100.000, outcomes $30.000 (Comida) and $10.000 (Varios); US$100,00 in, US$25,50 out.
// Last month: income $50.000, outcome $20.000.
test.use(signedInAs('reportes'));

test.beforeAll(async () => {
	const { id: user_id } = await newUser('reportes');
	const [icon, color] = ['tag', 'green'];
	const [ars, usd] = await insert('financial_accounts', [
		{ owner_id: user_id, name: 'Caja rep', currency: 'ARS', initial_balance: 0, icon, color },
		{ owner_id: user_id, name: 'Dólares rep', currency: 'USD', initial_balance: 0, icon, color }
	]);
	const [food, misc, pay] = await insert('categories', [
		{ user_id, name: 'Comida rep', kind: 'outcome', color, icon },
		{ user_id, name: 'Varios rep', kind: 'outcome', color, icon },
		{ user_id, name: 'Cobro rep', kind: 'income', color, icon }
	]);
	const [thisMonth, lastMonth] = [dayStart(monthDay(1, 1)), dayStart(monthDay(2))];
	const rows = [
		['income', 100_000_00, 'Sueldo rep', ars, pay, thisMonth],
		['outcome', 30_000_00, 'Super rep', ars, food, thisMonth],
		['outcome', 10_000_00, 'Kiosco rep', ars, misc, thisMonth],
		['income', 50_000_00, 'Sueldo previo rep', ars, pay, lastMonth],
		['outcome', 20_000_00, 'Super previo rep', ars, food, lastMonth],
		['income', 100_00, 'Cobro USD rep', usd, pay, thisMonth],
		['outcome', 25_50, 'Gasto USD rep', usd, food, thisMonth]
	] as const;
	await insert(
		'movements',
		rows.map(([type, amount, description, account_id, category_id, occurred_at]) => ({
			user_id,
			type,
			amount,
			description,
			account_id,
			category_id,
			occurred_at
		}))
	);
});

/** The value cell of a Reportes month total ("Ingresos", "Gastos", "Resultado"). */
const total = (page: Page, name: string) =>
	page.getByRole('region', { name, exact: true }).locator('.amount');

test('month totals in ARS and USD, last month by URL, and category slice amounts', async ({
	page
}) => {
	await page.goto('/reports');
	await expect(total(page, 'Ingresos')).toContainText('$100.000');
	await expect(total(page, 'Gastos')).toContainText('$40.000');
	await expect(total(page, 'Resultado')).toContainText('$60.000');
	const slice = (name: string) =>
		page
			.locator('section[aria-labelledby="cat-heading"] [role="listitem"]')
			.filter({ hasText: name });
	await expect(slice('Comida rep')).toContainText('$30.000');
	await expect(slice('Varios rep')).toContainText('$10.000');

	await page.goto(`/reports?month=${monthDay(2).slice(0, 7)}`);
	await expect(total(page, 'Ingresos')).toContainText('$50.000');
	await expect(total(page, 'Gastos')).toContainText('$20.000');

	await setCurrencyCookie(page, 'USD');
	await page.goto('/reports');
	await expect(total(page, 'Ingresos')).toContainText('US$100,00');
	await expect(total(page, 'Gastos')).toContainText('US$25,50');
	await expect(total(page, 'Resultado')).toContainText('US$74,50');
});
