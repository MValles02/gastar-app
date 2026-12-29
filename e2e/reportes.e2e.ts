import { expect, test, type Page } from '@playwright/test';
import { es } from '../src/lib/copy/es';
import {
	dayStart,
	gotoHydrated,
	insert,
	monthDay,
	newUser,
	setCurrencyCookie,
	signedInAs
} from './helpers';

// One fresh user with known movements, so every figure is a literal.
// This month: income $100.000, outcomes $30.000 (Comida), $10.000 (Varios) and a $5.000 fixed payment (Varios); US$100,00 in, US$25,50 out.
// Last month, also on day 1 so it compares on any day of this one: income $50.000, outcome $20.000.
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
	const [thisMonth, lastMonth] = [dayStart(monthDay(1, 1)), dayStart(monthDay(2, 1))];
	const [rule] = await insert('recurring_movements', [
		{
			user_id,
			type: 'outcome',
			description: 'Fijo rep',
			amount: 5_000_00,
			day_of_month: 1,
			account_id: ars,
			category_id: misc
		}
	]);
	const rows = [
		['income', 100_000_00, 'Sueldo rep', ars, pay, thisMonth],
		['outcome', 30_000_00, 'Super rep', ars, food, thisMonth],
		['outcome', 10_000_00, 'Kiosco rep', ars, misc, thisMonth],
		['outcome', 5_000_00, 'Fijo rep', ars, misc, thisMonth, rule],
		['income', 50_000_00, 'Sueldo previo rep', ars, pay, lastMonth],
		['outcome', 20_000_00, 'Super previo rep', ars, food, lastMonth],
		['income', 100_00, 'Cobro USD rep', usd, pay, thisMonth],
		['outcome', 25_50, 'Gasto USD rep', usd, food, thisMonth]
	] as const;
	await insert(
		'movements',
		rows.map(
			([type, amount, description, account_id, category_id, occurred_at, recurring_id = null]) => ({
				user_id,
				type,
				amount,
				description,
				account_id,
				category_id,
				occurred_at,
				recurring_id
			})
		)
	);
});

/** The Gastos block, with its comparison line. */
const outcome = (page: Page) => page.getByRole('region', { name: 'Gastos', exact: true });

/** The value cell of a Reportes month total ("Ingresos", "Gastos", "Resultado"). */
const total = (page: Page, name: string) =>
	page.getByRole('region', { name, exact: true }).locator('.amount');

test('month totals in ARS and USD, comparison with last month, last month by URL, and category slice amounts', async ({
	page
}) => {
	await page.goto('/reports');
	await expect(total(page, 'Ingresos')).toContainText('$100.000');
	await expect(total(page, 'Gastos')).toContainText('$45.000');
	await expect(total(page, 'Resultado')).toContainText('$55.000');
	// $40.000 against $20.000: the fixed payment is in Gastos, not in the comparison.
	await expect(outcome(page)).toContainText('Sin pagos fijos, $20.000 más que al');
	const slice = (name: string) =>
		page
			.locator('section[aria-labelledby="cat-heading"] [role="listitem"]')
			.filter({ hasText: name });
	await expect(slice('Comida rep')).toContainText('$30.000');
	await expect(slice('Varios rep')).toContainText('$15.000');

	await page.goto(`/reports?month=${monthDay(2).slice(0, 7)}`);
	await expect(total(page, 'Ingresos')).toContainText('$50.000');
	await expect(total(page, 'Gastos')).toContainText('$20.000');
	// The month before it has nothing to compare with.
	await expect(outcome(page)).not.toContainText('Sin pagos fijos');

	await setCurrencyCookie(page, 'USD');
	await page.goto('/reports');
	await expect(total(page, 'Ingresos')).toContainText('US$100,00');
	await expect(total(page, 'Gastos')).toContainText('US$25,50');
	await expect(total(page, 'Resultado')).toContainText('US$74,50');
});

test('a category opened from last month leads to that month of its movements', async ({ page }) => {
	await gotoHydrated(page, `/reports?month=${monthDay(2).slice(0, 7)}`);
	await page.getByRole('link', { name: /Comida rep/ }).click();
	const drawer = page.getByRole('dialog', { name: 'Comida rep' });
	await drawer.getByRole('link', { name: es.lifecycle.movements }).click();
	await expect(page).toHaveURL(/\/movements\?/);
	await expect(page.getByText('Super previo rep')).toBeVisible();
	await expect(page.getByText('Super rep')).toBeHidden();
});
