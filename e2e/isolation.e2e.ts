import { expect, test } from '@playwright/test';
import {
	dayStart,
	deleteRows,
	gotoHydrated,
	insert,
	monthDay,
	idByName,
	OTHER_EMAIL,
	post,
	SEED_EMAIL,
	signedInAs,
	userId,
	withDb
} from './helpers';

// Cross-user isolation: a user opens another user's detail URL and posts its update and delete actions; all
// are 404s and the seeded row (one no spec writes) comes out unchanged. Otro targets the demo user's account
// and movement; the demo user, whose plan gets the plan screens past their "no plan" redirect, targets otro's
// category, rule, and that category's limit screen.
for (const [path, table, owner, name, update] of [
	['/accounts', 'financial_accounts', SEED_EMAIL, 'Ahorro USD', { name: 'Hackeada' }],
	['/movements', 'movements', SEED_EMAIL, 'Compra de dólares', { description: 'Hackeado' }],
	['/categories', 'categories', OTHER_EMAIL, 'Ajena', { name: 'Hackeada' }],
	['/plan/recurring', 'recurring_movements', OTHER_EMAIL, 'Regla ajena', { amount: '1' }],
	['/plan/limits', 'categories', OTHER_EMAIL, 'Ajena', { amount: '1' }]
] as const) {
	test(`another user cannot read or write a ${path} row, and a malformed id is a 404`, async ({
		browser
	}) => {
		const id = await idByName(table, owner, name);
		const row = () => withDb((sql) => sql`select * from ${sql(table)} where id = ${id}`);
		const before = await row();
		const page = await browser.newPage(signedInAs(owner === SEED_EMAIL ? OTHER_EMAIL : SEED_EMAIL));
		try {
			expect((await page.goto(`${path}/${id}`))!.status()).toBe(404);
			expect((await post(page, `${path}/${id}?/update`, update)).status()).toBe(404);
			expect((await post(page, `${path}/${id}?/delete`)).status()).toBe(404);
			if (path === '/accounts')
				expect((await post(page, `${path}/${id}?/adjust`, { amount: '1' })).status()).toBe(404);
			expect((await page.goto(`${path}/x`))!.status()).toBe(404);
		} finally {
			await page.close();
		}
		expect(await row()).toEqual(before);
	});
}

test("another user's card statement cannot be marked as paid", async ({ browser }) => {
	const [id] = await insert('card_statements', [
		{
			user_id: await userId(SEED_EMAIL),
			source: 'galicia_visa',
			number_hash: `isolation-${Date.now()}`,
			closing: '2026-01-10',
			due_date: '2026-01-20'
		}
	]);
	const own = await idByName('financial_accounts', OTHER_EMAIL, 'Otra cuenta');
	const page = await browser.newPage(signedInAs(OTHER_EMAIL));
	try {
		expect((await post(page, `/accounts/${own}?/payStatement`, { id })).status()).toBe(404);
		const [row] = await withDb((sql) => sql`select paid_on from card_statements where id = ${id}`);
		expect(row.paid_on).toBeNull();
	} finally {
		await page.close();
		await withDb((sql) => sql`delete from card_statements where id = ${id}`);
	}
});

test("another user's category, rule and repeated outcome are never listed or offered", async ({
	page,
	browser
}) => {
	// The demo user: otro's category is not offered for a limit, nor taken when posted anyway.
	await gotoHydrated(page, '/plan/limits/new');
	await page.getByRole('button', { name: /Categoría/ }).click();
	const dialog = page.getByRole('dialog');
	await expect(dialog.getByText('Servicios', { exact: true })).toBeVisible();
	await expect(dialog.getByText('Ajena')).toHaveCount(0);
	const categoryId = await idByName('categories', OTHER_EMAIL, 'Ajena');
	const form = { categoryId, amount: '5', currency: 'ARS' };
	const body = await (await post(page, '/plan/limits/new', form, true)).json();
	expect(body.status).toBe(400);
	expect(body.data).toContain('Elegí una categoría.');
	await page.goto('/plan');
	await expect(page.getByText('Ajena')).toHaveCount(0);
	await expect(page.getByText('Regla ajena')).toHaveCount(0);

	// The demo user: otro's outcome repeated 3 months is not suggested, and its suggestion id leaves the rule form empty.
	const stamp = `Repetido ajeno ${Date.now()}`;
	const owner_id = await userId(OTHER_EMAIL);
	const [icon, color] = ['tag', 'green'];
	const [account_id] = await insert('financial_accounts', [
		{ owner_id, name: stamp, currency: 'ARS', initial_balance: 0, icon, color }
	]);
	const [category_id] = await insert('categories', [
		{ user_id: owner_id, name: stamp, kind: 'outcome', icon, color }
	]);
	await insert(
		'movements',
		[2, 3, 4].map((back) => ({
			user_id: owner_id,
			type: 'outcome',
			amount: 12_345_00,
			description: stamp,
			account_id,
			category_id,
			occurred_at: dayStart(monthDay(back))
		}))
	);
	const other = await browser.newPage(signedInAs(OTHER_EMAIL));
	try {
		await other.goto('/plan/setup?step=2');
		const href = (await other.getByRole('link', { name: new RegExp(stamp) }).getAttribute('href'))!;
		await page.goto('/plan/setup?step=2');
		await expect(page.getByText(stamp)).toHaveCount(0);
		await gotoHydrated(page, href);
		await expect(page.getByRole('dialog', { name: 'Nuevo pago fijo' })).toBeVisible();
		await expect(page.locator('input[name="description"]')).toHaveValue('');
		await expect(page.locator('input[name="amount"]')).toHaveValue('');
	} finally {
		await other.close();
		for (const table of ['movements', 'financial_accounts', 'categories'] as const)
			await deleteRows(table, OTHER_EMAIL, stamp);
	}
});
