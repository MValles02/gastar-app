import { expect, test } from '@playwright/test';
import { es } from '../src/lib/copy/es';
import { appDay } from './fakes.js';
import { dayStart, gotoHydrated, insert, newUser, signedInAs, withDb } from './helpers';

const t = es.accounts.card;
/** The day `n` days from today (negative: ago) in the app time zone, as YYYY-MM-DD. */
const day = (n: number) => appDay(Date.now() + n * 86_400_000);

test('card purchases stay pending until their statement is due or marked as paid', async ({
	browser
}) => {
	const user = await newUser('card-pending');
	const look = { icon: 'tag', color: 'green' };
	const [ars, usd] = await insert(
		'financial_accounts',
		['ARS', 'USD'].map((currency) => ({
			owner_id: user.id,
			name: `Banco ${currency}`,
			currency,
			initial_balance: 1_000_000_00,
			...look
		}))
	);
	const [category_id] = await insert('categories', [
		{ user_id: user.id, name: 'Compras', kind: null, ...look }
	]);
	const statement = (network: string, closing: number, due: number) => ({
		user_id: user.id,
		source: `galicia_${network}`,
		number_hash: `${network}${closing}`,
		closing: day(closing),
		due_date: day(due)
	});
	await insert('card_statements', [
		statement('visa', -20, -1),
		statement('visa', -3, 8),
		statement('mastercard', -4, 0)
	]);
	const purchases = [
		{ network: 'visa', on: -25, amount: 50_000_00, account_id: ars }, // due yesterday: debited
		{ network: 'visa', on: -3, amount: 100_000_00, account_id: ars }, // on the open statement, closing day included
		{ network: 'visa', on: -9, amount: 10_000_00, account_id: ars, credit: true },
		{ network: 'visa', on: -1, amount: 30_000_00, account_id: ars }, // on no statement yet
		{ network: 'mastercard', on: -6, amount: 20_000_00, account_id: ars }, // due today: still pending
		{ network: 'visa', on: -10, amount: 15_00, account_id: usd }
	];
	const ids = await insert(
		'movements',
		purchases.map((p) => ({
			user_id: user.id,
			type: p.credit ? 'income' : 'outcome',
			amount: p.amount,
			description: 'Consumo',
			account_id: p.account_id,
			category_id,
			occurred_at: dayStart(day(p.on))
		}))
	);
	await insert(
		'import_items',
		purchases.map((p, i) => ({
			user_id: user.id,
			account_id: p.account_id,
			external_key: `card-pending:${i}`,
			source: `galicia_${p.network}`,
			kind: 'card_purchase',
			status: 'approved',
			occurred_at: dayStart(day(p.on)),
			amount: p.amount,
			is_credit: !!p.credit,
			raw_description: 'CONSUMO',
			movement_id: ids[i]
		}))
	);

	const page = await browser.newPage(signedInAs('card-pending'));
	const figure = (title: string) =>
		page.getByRole('dialog').getByRole('listitem').filter({ hasText: title }).locator('.amount');
	const pay = (network: string) =>
		page.getByRole('button', { name: new RegExp(`${t.pay}.*${network}`) });
	try {
		await gotoHydrated(page, `/accounts/${ars}`);
		await expect(figure(t.pending)).toHaveText('$140.000');
		await expect(figure(t.bank)).toHaveText('$950.000');

		// One network's statement: the other keeps its own action, and the balance does not move.
		await pay('Visa').click();
		await expect(figure(t.pending)).toHaveText('$50.000');
		await expect(figure(t.bank)).toHaveText('$860.000');
		await expect(page.locator('.amount[data-size="hero"]')).toHaveText('$810.000');
		await expect(pay('Mastercard')).toBeVisible();

		// The mark covers the dollars of the same statement; undoing it there brings both back.
		await gotoHydrated(page, `/accounts/${usd}`);
		await expect(page.getByText(t.paid, { exact: true })).toBeVisible();
		await expect(figure(t.pending)).toHaveCount(0);
		await page.getByRole('button', { name: t.undoPaid('Visa') }).click();
		await expect(figure(t.pending)).toHaveText('US$15,00');

		// No recent statement: what is pending is unknown, so no figure is shown.
		await withDb(
			(sql) => sql`update card_statements set closing = closing - 41, due_date = due_date - 41
				where user_id = ${user.id} and source = 'galicia_visa'`
		);
		await gotoHydrated(page, `/accounts/${ars}`);
		await expect(page.getByRole('link', { name: new RegExp(t.upload) })).toBeVisible();
		await expect(figure(t.pending)).toHaveCount(0);
	} finally {
		await page.close();
	}
});
