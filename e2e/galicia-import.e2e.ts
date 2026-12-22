import { expect, test, type Page } from '@playwright/test';
import { es } from '../src/lib/copy/es';
import { visaStatement } from './galicia-pdf';
import {
	GALICIA_EMAIL,
	gotoHydrated,
	idByName,
	OTHER_EMAIL,
	pick,
	signedInAs,
	upload,
	userIdOf,
	withDb,
	waitForHydration,
	saveInPlace
} from './helpers';

test.describe.configure({ mode: 'serial' });

let page: Page;

/** The pending /imports row whose title contains `text`. */
// The items to review: not the "Aprobados solos" section below them.
const rows = () => page.locator('main li:not([aria-labelledby="auto-title"] *)');
const row = (text: string) => rows().filter({ hasText: text });

/** The user's imported items with their account, local day and signed amount, oldest key first. */
const items = () =>
	withDb(
		(sql) => sql`select i.id, a.name as account, i.kind, i.installment, i.source,
			to_char(i.occurred_at at time zone 'America/Argentina/Buenos_Aires', 'YYYY-MM-DD') as day,
			(case when i.is_credit then -i.amount else i.amount end)::int as cents
		from import_items i join financial_accounts a on a.id = i.account_id
		where i.user_id = (select id from "user" where email = ${GALICIA_EMAIL})
		order by i.external_key`
	);

/** The user's uploaded statements. */
const statements = () =>
	withDb(async (sql) => [
		...(await sql`select closing::text, due_date::text as due, paid_on::text as paid
			from card_statements where user_id = ${userIdOf(sql, GALICIA_EMAIL)} order by closing`)
	]);

test.beforeAll(async ({ browser }) => {
	// Local DBs are reused between runs: start from no items, no connection and no remembered MOVISTAR rule.
	await withDb(
		(sql) => sql`with u as (select id from "user" where email = ${GALICIA_EMAIL})
			, d as (delete from import_items where user_id in (select id from u))
			, s as (delete from card_statements where user_id in (select id from u))
			, r as (delete from import_rules where user_id in (select id from u) and match_value ilike 'MOVISTAR%')
			delete from galicia_connections where user_id in (select id from u)`
	);
	page = await browser.newPage(signedInAs(GALICIA_EMAIL));
});

test.afterAll(async () => {
	await page.close();
});

test('a statement lands its lines on the chosen pesos and dollar accounts', async () => {
	await page.goto('/profile/vinculaciones');
	await page.getByRole('link', { name: /Banco Galicia/ }).click();
	await expect(page).toHaveURL(/\/profile\/galicia$/);
	await waitForHydration(page);
	await pick(page, 'Pesos', 'Caja pesos');
	await pick(page, 'Dólares', 'Caja dólares');
	await saveInPlace(page);

	await upload(page, visaStatement());
	await expect(page).toHaveURL(/\/imports/);
	await expect(page.getByText('5 movimientos nuevos.')).toBeVisible();
	await expect(page.locator('main').getByText('TIENDA FICTICIA_CS 03/06')).toBeVisible();
	await expect(page.locator('main').getByText('Impuestos y percepciones')).toBeVisible();

	// Installments and taxes at the closing date, single purchases at their own date; credits signed.
	expect(
		(await items()).map(({ account, kind, installment, source, day, cents }) => ({
			account,
			kind,
			installment,
			source,
			day,
			cents
		}))
	).toEqual(
		expect.arrayContaining([
			{
				account: 'Caja pesos',
				kind: 'card_installment',
				installment: '03/06',
				source: 'galicia_visa',
				day: '2026-09-29',
				cents: 10_000_00
			},
			{
				account: 'Caja pesos',
				kind: 'card_purchase',
				installment: null,
				source: 'galicia_visa',
				day: '2026-09-10',
				cents: 2_500_50
			},
			{
				account: 'Caja dólares',
				kind: 'card_purchase',
				installment: null,
				source: 'galicia_visa',
				day: '2026-09-12',
				cents: 15_00
			},
			{
				account: 'Caja pesos',
				kind: 'card_purchase',
				installment: null,
				source: 'galicia_visa',
				day: '2026-09-14',
				cents: -500_00
			},
			{
				account: 'Caja pesos',
				kind: 'card_taxes',
				installment: null,
				source: 'galicia_visa',
				day: '2026-09-29',
				cents: 150_00
			}
		])
	);
	expect(await items()).toHaveLength(5);
	expect(await statements()).toEqual([{ closing: '2026-09-29', due: '2026-10-13', paid: null }]);
});

test('uploading the same statement again only fills a missing due date', async () => {
	// As a statement uploaded before due dates were stored, already marked as paid.
	await withDb(
		(sql) => sql`update card_statements set due_date = null, paid_on = '2026-10-05'
			where user_id = ${userIdOf(sql, GALICIA_EMAIL)}`
	);
	await upload(page, visaStatement());
	await expect(page.getByText('Sin movimientos nuevos.')).toBeVisible();
	await expect(rows()).toHaveCount(5);
	expect(await statements()).toEqual([
		{ closing: '2026-09-29', due: '2026-10-13', paid: '2026-10-05' }
	]);
});

test('a statement that does not add up to its total is rejected with nothing written', async () => {
	await upload(page, visaStatement({ number: 'VI00000000007654321', total: '12.065,51' }));
	await expect(page.getByRole('alert')).toBeVisible();
	await expect(page).toHaveURL(/\/profile\/galicia/);
	await page.goto('/imports');
	await expect(rows()).toHaveCount(5);
});

test('a remembered merchant matches the same merchant with another reference code next month', async () => {
	const category = `Servicios Galicia ${Date.now()}`;
	await gotoHydrated(page, '/categories/new');
	await page.locator('input[name="name"]').fill(category);
	await page.getByRole('radio', { name: 'Gastos' }).check();
	await page.getByRole('button', { name: 'Guardar', exact: true }).click();
	// Saving closes the drawer: still on the list.
	await expect(page.getByRole('dialog')).toBeHidden();
	await expect(page).toHaveURL(/\/categories$/);
	const categoryId = await idByName('categories', GALICIA_EMAIL, category);

	await upload(
		page,
		visaStatement({
			number: 'VI00000000002222222',
			cafe: { reference: 'MOVISTAR DA 000000583683789', voucher: '000901' }
		})
	);
	await expect(page).toHaveURL(/\/imports/);
	await waitForHydration(page);
	await page
		.locator('[role="list"] > [role="listitem"]')
		.filter({ hasText: 'MOVISTAR DA' })
		.getByRole('link')
		.click();
	const drawer = page.getByRole('dialog', { name: 'Revisar movimiento' });
	await expect(drawer).toBeVisible();
	await pick(page, 'Categoría', category);
	await page.getByRole('switch', { name: es.imports.review.remember('') }).check();
	await drawer.getByRole('button', { name: 'Aprobar', exact: true }).click();
	await expect(drawer).toHaveCount(0);

	// Next month: same merchant, another code; the upload approves it with the learned category.
	await upload(
		page,
		visaStatement({
			number: 'VI00000000003333333',
			cafe: { reference: 'MOVISTAR DA 000000600111222', voucher: '000902' }
		})
	);
	// The upload auto-approves before it redirects to the inbox.
	await expect(page).toHaveURL(/\/imports/);
	// Nothing left to review, and the new category holds both months' movements: approved with the learned category.
	await expect(row('MOVISTAR')).toHaveCount(0);
	await page.goto(`/movements?category=${categoryId}&all=1`);
	await expect(page.getByRole('main').getByRole('link', { name: /MOVISTAR/i })).toHaveCount(2);
});

test('another user cannot open the imported items', async ({ browser }) => {
	await page.goto('/imports');
	const itemHref = await row('TIENDA FICTICIA_CS').getByRole('link').first().getAttribute('href');
	const p = await browser.newPage(signedInAs(OTHER_EMAIL));
	try {
		expect((await p.goto(itemHref!))!.status()).toBe(404);
		await p.goto('/imports');
		await expect(p.locator('main').getByText('TIENDA FICTICIA_CS')).toHaveCount(0);
	} finally {
		await p.close();
	}
});
