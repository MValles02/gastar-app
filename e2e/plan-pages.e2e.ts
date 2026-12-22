import { expect, test, type Page } from '@playwright/test';
import { es } from '../src/lib/copy/es';
import {
	dayStart,
	fillSavings,
	fillSavingsDrawer,
	insert,
	limitsRegion,
	linkId,
	monthDay,
	newUser,
	pick,
	pickDay,
	post,
	save,
	signedInAs,
	WHOLE_PESOS_ERROR,
	gotoHydrated
} from './helpers';

// Everything runs as one fresh user, so no other spec (and no demo-user month total) is disturbed.
// Tests are serial: each leaves the plan the next one expects (see the order below).
test.describe.configure({ mode: 'serial' });
test.use(signedInAs('plan-pages'));

let food = '';

test.beforeAll(async () => {
	const { id: user_id } = await newUser('plan-pages');
	const [icon, color] = ['tag', 'green'];
	const [account_id] = await insert('financial_accounts', [
		{ owner_id: user_id, name: 'Caja e2e', currency: 'ARS', initial_balance: 0, icon, color },
		{ owner_id: user_id, name: 'Dólares e2e', currency: 'USD', initial_balance: 0, icon, color }
	]);
	[food] = await insert('categories', [
		{ user_id, name: 'Comida e2e', kind: 'outcome', color, icon },
		{ user_id, name: 'Gym e2e', kind: 'outcome', color, icon },
		{ user_id, name: 'Cobro e2e', kind: 'income', color, icon }
	]);
	// Last month's spending gives Comida a suggested limit (30.000 over 3 months = 10.000).
	await insert('movements', [
		{
			user_id,
			type: 'outcome',
			amount: 30_000_00,
			description: 'Super previo e2e',
			account_id,
			category_id: food,
			occurred_at: dayStart(monthDay(2))
		}
	]);
});

/** A row of the Disponible card by its label. */
const kv = (page: Page, label: string) => page.locator('.tile', { hasText: label });
const available = (page: Page) =>
	page.getByRole('region', { name: /^Disponible$/ }).locator(".amount[data-size='hero']");

test('the wizard saves the income, savings and limits its summary shows', async ({ page }) => {
	await gotoHydrated(page, '/plan/setup');
	await page.getByRole('link', { name: 'Nuevo ingreso fijo' }).click();
	const drawer = page.getByRole('dialog', { name: 'Nuevo ingreso fijo' });
	await expect(drawer).toBeVisible();
	await drawer.locator('input[name="description"]').fill('Sueldo e2e');
	await drawer.locator('input[name="amount"]').fill('1.000.000');
	await pickDay(page, '5');
	await pick(page, 'Cuenta', 'Caja e2e');
	await pick(page, 'Categoría', 'Cobro e2e');
	await save(drawer).click();
	await expect(page.getByRole('link', { name: /Sueldo e2e/ })).toBeVisible();

	await gotoHydrated(page, '/plan/setup?step=3');
	await fillSavings(page, { option: '10%' });
	await page.getByRole('button', { name: 'Siguiente' }).click();
	await expect(page).toHaveURL(/\/plan\/setup\?step=4$/);
	await page.getByRole('button', { name: 'Usar sugeridos' }).click();
	await expect(page.getByRole('link', { name: /Comida e2e/ })).toBeVisible();
	await page.getByRole('link', { name: 'Nuevo límite' }).click();
	const limitDrawer = page.getByRole('dialog', { name: 'Nuevo límite' });
	await pick(page, 'Categoría', 'Gym e2e');
	await limitDrawer.locator('input[name="amount"]').fill('5.000');
	await save(limitDrawer).click();
	await expect(page.getByRole('link', { name: /Gym e2e/ })).toBeVisible();

	await page.getByRole('link', { name: 'Siguiente' }).click();
	const summary = page.locator('dl');
	await expect(summary).toContainText('1.000.000');
	await expect(summary).toContainText('100.000');
	await expect(summary).toContainText('900.000');
	await expect(summary).toContainText('Comida e2e');
	await expect(summary).toContainText('Gym e2e');
	await save(page).click();
	await expect(page.getByText('Plan guardado.')).toBeVisible();
});

test('10 % savings follows an income change, Otro validates and saves both', async ({ page }) => {
	await gotoHydrated(page, '/plan');
	await expect(kv(page, es.plan.income)).toContainText('1.000.000');
	await expect(kv(page, 'Ahorro')).toContainText('100.000');
	await expect(available(page)).toContainText('900.000');

	// The Ahorro drawer opens over the plan; 10 % is the pick.
	await page.getByRole('link', { name: es.plan.savings.title, exact: true }).click();
	await expect(page).toHaveURL(/\/plan$/);
	await expect(page.getByRole('radio', { name: es.plan.savings.percent })).toBeChecked();
	await expect(page.locator('input[name="savingsValue"]')).toHaveValue('10');
	// The drawer stays open across the reloads below: its history entry must not keep the drawer
	// state, or the final saves would pop back onto it and reopen the drawer (#514).

	// Raise the income through the rule's update action.
	await gotoHydrated(page, '/plan');
	const id = await linkId(page.getByRole('link', { name: /Sueldo e2e/ }));
	const res = await post(page, `/plan/recurring/${id}?/update`, { amount: '2.000.000' });
	expect(res.ok()).toBe(true);
	await gotoHydrated(page, '/plan');
	await expect(kv(page, es.plan.income)).toContainText('2.000.000');
	await expect(kv(page, 'Ahorro')).toContainText('200.000');
	await expect(available(page)).toContainText('1.800.000');

	// The Ahorro drawer: invalid values are rejected, valid ones saved and the drawer closes.
	const openDrawer = async () => {
		await gotoHydrated(page, '/plan');
		await page.getByRole('link', { name: es.plan.savings.title, exact: true }).click();
		return page.getByRole('dialog');
	};
	const alert = page.getByRole('alert');
	let drawer = await openDrawer();
	await fillSavingsDrawer(page, { unit: 'percent', value: '150' });
	await save(drawer).click();
	await expect(alert).toHaveText('Ingresá un porcentaje entre 0 y 100.');

	await fillSavingsDrawer(page, { unit: 'percent', value: '12,5' });
	await save(drawer).click();
	await expect(drawer).toBeHidden();
	await expect(kv(page, 'Ahorro')).toContainText('250.000');

	drawer = await openDrawer();
	await fillSavingsDrawer(page, { unit: 'amount', value: '100.000' });
	await save(drawer).click();
	await expect(drawer).toBeHidden();
	await expect(kv(page, 'Ahorro')).toContainText('100.000');
});

test('new limit: invalid amount, then the average saves', async ({ page }) => {
	// Free Comida (it holds a suggested limit from the wizard) so it is on offer again.
	await post(page, `/plan/limits/${food}?/delete`);

	await gotoHydrated(page, '/plan/limits/new');
	await pick(page, 'Categoría', 'Comida e2e');
	await page.locator('input[name="amount"]').fill('100,5');
	await page.getByRole('button', { name: 'Guardar', exact: true }).click();
	await expect(page.getByRole('alert')).toContainText(WHOLE_PESOS_ERROR);
	await page.getByRole('button', { name: /^Usar promedio/ }).click();
	await expect(page.locator('input[name="amount"]')).toHaveValue(/^10\.?000$/);
	await page.getByRole('button', { name: 'Guardar', exact: true }).click();
	await expect(page.getByRole('dialog')).toBeHidden();
	await expect(page).toHaveURL(/\/plan$/);
	await expect(limitsRegion(page)).toContainText('Comida e2e');
});

test('re-submitting step 3 keeps a this-month-only plan this-month-only', async ({ page }) => {
	const repeat = page.getByRole('switch', { name: 'Usar este plan todos los meses' });
	const save = async (check: boolean) => {
		await gotoHydrated(page, '/plan/setup?step=5');
		if ((await repeat.isChecked()) !== check) await repeat.click();
		await page.getByRole('button', { name: 'Guardar', exact: true }).click();
		await expect(page.getByText('Plan guardado.')).toBeVisible();
	};
	await save(false);

	await gotoHydrated(page, '/plan/setup?step=3');
	await page.getByRole('button', { name: 'Siguiente' }).click();
	await expect(page).toHaveURL(/\/plan\/setup\?step=4$/);

	await gotoHydrated(page, '/plan/setup?step=5');
	await expect(repeat).not.toBeChecked();
	await save(true);
});

test('Eliminar plan on /plan removes the plan and keeps the fixed incomes', async ({ page }) => {
	await gotoHydrated(page, '/plan');
	await page.getByRole('button', { name: 'Eliminar plan' }).click();
	await expect(page.getByText('¿Eliminar este plan?')).toBeVisible();
	await page.getByRole('alertdialog').getByRole('button', { name: 'Eliminar' }).click();
	await expect(page).toHaveURL(/\/plan$/);
	await expect(page.getByText('Sin plan')).toBeVisible();
	await expect(page.getByRole('link', { name: /Sueldo e2e/ })).toBeVisible();

	// Without a plan the plan-only screens go back to /plan, and the wizard opens again.
	for (const url of ['/plan/savings', '/plan/limits/new']) {
		await page.goto(url);
		await expect(page).toHaveURL(/\/plan$/);
	}
	await page.goto('/plan/setup');
	await expect(page).toHaveURL(/\/plan\/setup$/);
});

test.describe('Próximos meses', () => {
	test.use(signedInAs('plan-upcoming'));

	test.beforeAll(async () => {
		const { id: user_id } = await newUser('plan-upcoming');
		const [icon, color] = ['tag', 'green'];
		const [account_id] = await insert('financial_accounts', [
			{ owner_id: user_id, name: 'Caja e2e', currency: 'ARS', initial_balance: 0, icon, color }
		]);
		const [pay, bill] = await insert('categories', [
			{ user_id, name: 'Cobro e2e', kind: 'income', color, icon },
			{ user_id, name: 'Casa e2e', kind: 'outcome', color, icon }
		]);
		const rule = { user_id, account_id, day_of_month: 12, ends_month: null };
		const outcome = { ...rule, type: 'outcome', category_id: bill };
		// monthDay counts back from 1 = this month: -1 is two months ahead.
		const ends_month = monthDay(-1).slice(0, 7);
		await insert('recurring_movements', [
			{ ...rule, type: 'income', category_id: pay, description: 'Sueldo', amount: 1_000_000_00 },
			{ ...outcome, description: 'Alquiler', amount: 200_000_00 },
			{ ...outcome, description: 'Heladera', amount: 100_000_00, ends_month }
		]);
		await insert('spending_plans', [{ user_id, currency: 'ARS', savings: 0, month: null }]);
	});

	test('a payment in cuotas counts until its last month', async ({ page }) => {
		await page.goto('/plan');
		const months = page.getByRole('region', { name: es.plan.upcoming.title }).getByRole('listitem');
		await expect(months).toHaveCount(6);
		await expect(months.nth(1).locator('.amount')).toHaveText('$700.000');
		await expect(months.nth(2).locator('.amount')).toHaveText('$800.000');
	});
});
