import { expect, test, type Page } from '@playwright/test';
import {
	dayStart,
	deleteRows,
	fillMovement,
	findMovements,
	idByName,
	insert,
	limitsRegion,
	linkId,
	newUser,
	pick,
	post,
	SEED_EMAIL,
	signedInAs,
	todayInAppTz,
	gotoHydrated,
	save
} from './helpers';

// The figures-delta tests run as this file's own user: no other spec writes its data, unlike the seeded
// `otro`, whose USD movements other files write in parallel.
const USER = 'plan-budget';

test.beforeAll(async () => {
	const { id: user_id } = await newUser(USER);
	const [icon, color] = ['tag', 'blue'];
	const [usd, ars] = await insert('financial_accounts', [
		{
			owner_id: user_id,
			name: 'Otra cuenta',
			currency: 'USD',
			initial_balance: 500_00,
			icon,
			color
		},
		{
			owner_id: user_id,
			name: 'Otra cuenta pesos',
			currency: 'ARS',
			initial_balance: 500_00,
			icon,
			color
		}
	]);
	const [category_id] = await insert('categories', [{ user_id, name: 'Ajena', color, icon }]);
	await insert('recurring_movements', [
		{
			user_id,
			type: 'outcome',
			description: 'Regla ajena',
			amount: 50_00,
			day_of_month: 10,
			account_id: usd,
			category_id
		},
		{
			user_id,
			type: 'income',
			description: 'Sueldo',
			amount: 200_000_00,
			day_of_month: 1,
			account_id: ars,
			category_id
		}
	]);
	// The plan counts USD at the last ARS->USD transfer's rate: US$1 = $1.000.
	await insert('movements', [
		{
			user_id,
			type: 'transfer',
			amount: 100_000_00,
			description: 'Compra de dólares',
			account_id: ars,
			destination_account_id: usd,
			destination_amount: 100_00,
			exchange_rate: 1_000_00,
			occurred_at: dayStart(todayInAppTz())
		}
	]);
	// A plan with no savings and no limits.
	await insert('spending_plans', [{ user_id, currency: 'ARS', month: null }]);
});

/** Creates an outcome through the form, runs `fn`, and always deletes the movement afterwards. */
async function withOutcome(
	page: Page,
	o: { amount: string; account: string; currency: 'ARS' | 'USD' },
	fn: () => Promise<void>
) {
	const description = `Plan e2e ${Date.now()}`;
	let hrefs: string[] = [];
	const find = async () => {
		hrefs = await findMovements(page, description, o.currency);
	};
	try {
		await fillMovement(page, {
			type: 'Gasto',
			// No date: the form defaults to today, which is always this month. The caller runs as this
			// file's own user, so no parallel spec can pick this transient movement. (Picking the 1st
			// broke on the 1st: the calendar deselects an already-selected day and the drawer stays open.)
			amount: o.amount,
			description,
			account: o.account,
			category: 'Ajena'
		});
		await page.getByRole('button', { name: 'Guardar', exact: true }).click();
		await expect(page.getByText('Movimiento guardado.')).toBeVisible();
		// Look the movement up now so the delete in `finally` is just a POST: the shorter the movement
		// exists, the less it can disturb specs that compare account totals in parallel.
		await find();
		await fn();
	} finally {
		if (hrefs.length === 0) await find();
		for (const href of hrefs) await post(page, `${href}?/delete`);
	}
}

/** The summary figures of /plan by label, as integer minor-unit magnitudes (ARS has no decimals). */
async function figures(page: Page) {
	// Server-rendered, so no hydration wait: keeps the window in which a transient movement exists short.
	await page.goto('/plan');
	const out: Record<string, number> = {};
	// Savings, pending fixed payments and spent show a minus; the equation uses their magnitudes.
	for (const tile of await page.locator('.tile').all()) {
		const label = ((await tile.locator('p').first().textContent()) ?? '').trim();
		const amount = tile.locator('.amount');
		if (await amount.count()) out[label] = Number((await amount.innerText()).replace(/\D/g, ''));
	}
	// Disponible is the hero amount of the summary card (signed).
	const hero = await page
		.getByRole('region', { name: /^Disponible$/ })
		.locator(".amount[data-size='hero']")
		.innerText();
	out['Disponible'] = Number(hero.replace(/\D/g, '')) * (/[-−]/.test(hero) ? -1 : 1);
	return out;
}

/**
 * Re-saves the demo user's seeded ARS plan (scripts/seed.js: savings 150.000, Supermercado limit
 * 300.000) through the plan screens' actions, so a run interrupted mid-test cannot leave a modified
 * plan behind. Logged in as the demo user.
 */
async function restoreDemoPlan(page: Page) {
	await post(page, '/plan/savings?/update', {
		savingsOption: 'other',
		savingsUnit: 'amount',
		savingsValue: '150.000'
	});
	await page.goto('/categories');
	const superId = await linkId(page.getByRole('link', { name: /Supermercado/ }).first());
	const edit = await post(page, `/plan/limits/${superId}?/update`, { amount: '300.000' });
	if (edit.status() === 404)
		await post(page, '/plan/limits/new', {
			categoryId: superId,
			amount: '300.000',
			currency: 'ARS'
		});
}

/** The Supermercado limit's meter on /plan; its value text carries "<spent> de <limit>". */
const superMeter = (page: Page) =>
	limitsRegion(page).getByRole('meter', { name: 'Límite de Supermercado' });

test('deleting a category removes its limit', async ({ page }) => {
	await restoreDemoPlan(page);
	const name = 'Límite e2e';
	await deleteRows('categories', SEED_EMAIL, name);
	try {
		await gotoHydrated(page, '/categories/new');
		await page.getByLabel('Nombre').fill(name);
		await page.getByRole('button', { name: 'Guardar', exact: true }).click();
		// Saving closes the drawer: still on the list.
		await expect(page.getByRole('dialog')).toBeHidden();
		await expect(page).toHaveURL(/\/categories$/);
		const id = await idByName('categories', SEED_EMAIL, name);

		await gotoHydrated(page, '/plan/limits/new');
		await pick(page, 'Categoría', name);
		await page.locator('input[name="amount"]').fill('5.000');
		await page.getByRole('button', { name: 'Guardar', exact: true }).click();
		await expect(page.getByRole('dialog')).toBeHidden();
		await expect(page).toHaveURL(/\/plan$/);
		const limits = limitsRegion(page);
		await expect(limits).toContainText(name);
		await expect(limits.getByRole('meter', { name: `Límite de ${name}` })).toHaveAttribute(
			'aria-valuetext',
			/de \$\s?5\.000$/
		);

		await gotoHydrated(page, `/categories/${id}`);
		await page.getByRole('button', { name: 'Eliminar' }).click();
		await page.getByRole('alertdialog').getByRole('button', { name: 'Eliminar' }).click();
		await expect(page.getByRole('dialog')).toBeHidden();
		await expect(page).toHaveURL(/\/categories$/);

		await page.goto('/plan');
		await expect(page.getByText(name)).toHaveCount(0);
		expect((await page.goto(`/plan/limits/${id}`))!.status()).toBe(404);
	} finally {
		await deleteRows('categories', SEED_EMAIL, name);
	}
});

test('a limit amount edited in its drawer persists', async ({ page }) => {
	await restoreDemoPlan(page);
	try {
		await gotoHydrated(page, '/plan');
		await limitsRegion(page)
			.getByRole('link', { name: /Supermercado/ })
			.click();
		const drawer = page.getByRole('dialog', { name: 'Límite de Supermercado' });
		await drawer.locator('input[name="amount"]').fill('310.000');
		await save(drawer).click();
		await expect(drawer).toBeHidden();
		await expect(superMeter(page)).toHaveAttribute('aria-valuetext', /de \$\s?310\.000$/);
	} finally {
		await restoreDemoPlan(page);
	}
});

test.describe('received income', () => {
	test.use(signedInAs('plan-income'));

	let user_id = '';
	test.beforeAll(async () => {
		user_id = (await newUser('plan-income')).id;
	});

	test('income above the fixed ones raises Disponible, a salary paid in parts does not', async ({
		page
	}) => {
		const [icon, color] = ['tag', 'blue'];
		const [accountId] = await insert('financial_accounts', [
			{ owner_id: user_id, name: 'Banco', currency: 'ARS', initial_balance: 0, icon, color }
		]);
		const [salary, extra] = await insert('categories', [
			{ user_id, name: 'Sueldo', kind: 'income', color, icon },
			{ user_id, name: 'Aguinaldo', kind: 'income', color, icon }
		]);
		await insert('recurring_movements', [
			{
				user_id,
				type: 'income',
				description: 'Sueldo',
				amount: 1_000_000_00,
				day_of_month: 1,
				account_id: accountId,
				category_id: salary
			}
		]);
		await insert('spending_plans', [{ user_id, currency: 'ARS', month: null }]);
		const receive = async (description: string, amount: string, categoryId: string) => {
			const res = await post(page, '/movements/new', {
				type: 'income',
				amount,
				description,
				accountId,
				categoryId,
				occurredAt: todayInAppTz()
			});
			expect(res.ok()).toBe(true);
		};
		expect((await figures(page))['Disponible']).toBe(1_000_000);

		// The first half links to the rule by its description and counts in the rule's category, not its own.
		await receive('Sueldo', '500.000', extra);
		await receive('Sueldo, segunda parte', '500.000', salary);
		expect((await figures(page))['Disponible']).toBe(1_000_000);

		await receive('Aguinaldo', '300.000', extra);
		const after = await figures(page);
		expect(after['Ingresos']).toBe(1_300_000);
		expect(after['Disponible']).toBe(1_300_000);
	});
});

test.describe('as another user', () => {
	test.use(signedInAs(USER));

	test('the plan counts USD in pesos at the last purchase rate', async ({ page }) => {
		await page.goto('/plan');

		const before = await figures(page);
		await withOutcome(
			page,
			{ amount: '10,00', account: 'Otra cuenta', currency: 'USD' },
			async () => {
				const after = await figures(page);
				expect(after['Disponible']).toBe(before['Disponible'] - 10_000);
				expect(after['Gastado']).toBe(before['Gastado'] + 10_000);
			}
		);
	});

	test('a reimbursement in the same category offsets spending, never below zero', async ({
		page
	}) => {
		const description = `Reintegro e2e ${Date.now()}`;
		await page.goto('/plan');
		const ruleId = await linkId(page.getByRole('link', { name: /Regla ajena/ }).first());
		await page.goto(`/plan/recurring/${ruleId}`);
		const accountId = (await page
			.locator('input[name="accountId"]:is(:checked, [type="hidden"])')
			.getAttribute('value'))!;
		const categoryId = (await page
			.locator('input[name="categoryId"]:is(:checked, [type="hidden"])')
			.getAttribute('value'))!;
		const add = async (type: 'outcome' | 'income', amount: string) => {
			const res = await post(page, '/movements/new', {
				type,
				amount,
				description,
				accountId,
				categoryId,
				occurredAt: todayInAppTz()
			});
			expect(res.ok()).toBe(true);
		};
		try {
			const before = await figures(page);
			await add('outcome', '100,00');
			await add('income', '40,00');
			const net = await figures(page);
			expect(net['Gastado']).toBe(before['Gastado'] + 60_000);
			expect(net['Disponible']).toBe(before['Disponible'] - 60_000);

			// Reimbursements above the outcome clamp at zero for the category.
			await add('income', '70,00');
			const clamped = await figures(page);
			expect(clamped['Gastado']).toBe(before['Gastado']);
			expect(clamped['Disponible']).toBe(before['Disponible']);
		} finally {
			for (const href of await findMovements(page, description, 'USD'))
				await post(page, `${href}?/delete`);
		}
	});

	test('paying a fixed payment moves it from Pendientes to Gastado; paying more lowers Disponible', async ({
		page
	}) => {
		// The payment links itself to the rule by description (rule amount 50,00 follows a higher charge).
		const description = 'Regla ajena';
		await page.goto('/plan');
		const id = await linkId(page.getByRole('link', { name: /Regla ajena/ }).first());
		await page.goto(`/plan/recurring/${id}`);
		const accountId = (await page
			.locator('input[name="accountId"]:is(:checked, [type="hidden"])')
			.getAttribute('value'))!;
		const categoryId = (await page
			.locator('input[name="categoryId"]:is(:checked, [type="hidden"])')
			.getAttribute('value'))!;
		const pay = async (amount: string) => {
			const res = await post(page, '/movements/new', {
				type: 'outcome',
				amount,
				description,
				accountId,
				categoryId,
				occurredAt: todayInAppTz()
			});
			expect(res.ok()).toBe(true);
		};
		const remove = async () => {
			for (const href of await findMovements(page, description, 'USD'))
				await post(page, `${href}?/delete`);
		};
		try {
			const open = await figures(page);
			expect(open['Por pagar']).toBeGreaterThanOrEqual(50_000);

			await pay('50,00');
			const exact = await figures(page);
			expect(exact['Disponible']).toBe(open['Disponible']);
			expect(exact['Gastado']).toBe(open['Gastado'] + 50_000);
			expect(exact['Por pagar']).toBe(open['Por pagar'] - 50_000);

			await remove();
			await pay('70,00');
			const over = await figures(page);
			expect(over['Disponible']).toBe(open['Disponible'] - 20_000);
			expect(over['Gastado']).toBe(open['Gastado'] + 70_000);
			expect(over['Por pagar']).toBe(open['Por pagar'] - 50_000);
		} finally {
			await remove();
			// A higher charge moved the rule's amount: put it back.
			await post(page, `/plan/recurring/${id}?/update`, { amount: '50' });
		}
	});
});
