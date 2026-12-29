import { expect, test, type Page } from '@playwright/test';
import { es } from '../src/lib/copy/es';
import {
	BASE_URL,
	deleteRows,
	findMovements,
	idByName,
	IMPORT_EMAIL,
	insert,
	MOVEMENT_DETAIL_RE,
	OTHER_EMAIL,
	pick,
	openItem,
	pickDate,
	post,
	reviewDrawer,
	signedInAs,
	SYNC_WAIT,
	userId,
	userIdOf,
	withDb,
	gotoHydrated,
	save,
	waitForHydration,
	saveInPlace
} from './helpers';
import { appDay, arDaysAgo, DAY_MS, FAKE_MP } from './fakes.js';

const BEARER_RE = /^Bearer APP_USR-fake-\d+$/;
const MP_PATH = '/profile/mercado-pago';
const LINKS_PATH = '/profile/vinculaciones';

test.describe.configure({ mode: 'serial' });

let page: Page;

// The items to review: not the "Aprobados solos" section below them.
const rows = () =>
	page.locator('[role="list"] > [role="listitem"]:not([aria-labelledby="auto-title"] *)');
const autoRows = () => page.locator('[aria-labelledby="auto-title"] [role="listitem"]');
const fake = (path: string, body?: unknown) =>
	fetch(FAKE_MP.url + path, {
		method: body === undefined ? 'GET' : 'POST',
		body: body === undefined ? undefined : JSON.stringify(body)
	});
const calls = async () =>
	(await (await fake('/__fake/requests')).json()) as {
		method: string;
		path: string;
		query: Record<string, string>;
		authorization: string | null;
	}[];
const reportRequests = async () =>
	(await calls()).filter((r) => r.method === 'POST' && r.path === '/v1/account/release_report')
		.length;
/** begin_date of every payments search, oldest call first. */
const searchBegins = async () =>
	(await calls())
		.filter((r) => r.path === '/v1/payments/search')
		.map((r) => Date.parse(r.query.begin_date));
const SYNCED = /^(Listo\.|Recién|Hace )/;

/** The sync outcome: the body status (done, failed) or the header's last-run label. */
const syncLine = (p: Page, expected: RegExp) =>
	p.locator('header .ago, [role="status"]').filter({ hasText: expected }).first();

/** Clicks "Sincronizar" and reloads until the run is over (the lease is taken before the redirect). */
async function syncNow(expected = SYNCED) {
	await gotoHydrated(page, '/imports');
	// Wait for the action: once it answers, the lease is held and stale statuses can't match.
	await Promise.all([
		page.waitForResponse((r) => r.request().method() === 'POST' && r.url().includes('/imports')),
		page.getByRole('button', { name: 'Sincronizar' }).click()
	]);
	await expect(async () => {
		await page.reload();
		await expect(syncLine(page, expected)).toBeVisible();
	}).toPass(SYNC_WAIT);
}

/** Links Mercado Pago through the UI (fake OAuth) and picks the receiving account. */
async function link(p: Page, accountName: string) {
	await p.goto(MP_PATH);
	await p.getByRole('button', { name: es.profile.linkAction.connect, exact: true }).click();
	await expect(p).toHaveURL(/\/profile\/mercado-pago\?linked=1$/);
	await waitForHydration(p);
	await pick(p, 'Entra en', accountName);
	await saveInPlace(p);
}

const accountRow = async () => {
	await page.goto('/accounts');
	return (await page.getByRole('link', { name: /Mercado Pago/ }).textContent())!.trim();
};

// Letters only, so the digits of the suffix never leak into balance parsing; local DBs are reused.
const sfx = Date.now()
	.toString()
	.replace(/\d/g, (d) => 'abcdefghij'[Number(d)]);
const CATEGORY = `Cat MP ${sfx}`;
const SECOND = `Cuenta MP ${sfx}`;
const AMIGA_DESC = `Pago amiga ${sfx}`;
const PAYOUT_DESC = `Retiro MP ${sfx}`;
const YIELD_DESC = `Rendimiento MP ${sfx}`;
const USD_ACCOUNT = `Cuenta USD ${sfx}`;

/** Rounded whole-peso balance shown on /accounts for the account whose name matches `name`. */
const balanceOf = async (name: string) => {
	await page.goto('/accounts');
	const text = await page.getByRole('link', { name }).locator('.amount').first().textContent();
	return Number(text!.replace(/[^\d-]/g, ''));
};

const flash = (text: string) => expect(page.getByText(text)).toBeVisible();

/** The review drawer (the topmost dialog once a picker is open). */
const drawer = () => reviewDrawer(page);
const approve = () => drawer().getByRole('button', { name: 'Aprobar', exact: true });

const rememberBox = (label = '') =>
	page.getByRole('switch', { name: es.imports.review.remember(label) });

test.beforeAll(async ({ browser }) => {
	await fake('/__fake/reset', {});
	page = await browser.newPage(signedInAs(IMPORT_EMAIL));
	expect((await post(page, '/dev/mp-reset')).status()).toBe(204);
	await link(page, 'Mercado Pago');
	// The category and second account the approvals below use.
	const [user_id, icon, color] = [await userId(IMPORT_EMAIL), 'tag', 'blue'];
	await insert('categories', [{ user_id, name: CATEGORY, kind: 'income', color, icon }]);
	await insert(
		'financial_accounts',
		[
			[SECOND, 'ARS'],
			[USD_ACCOUNT, 'USD']
		].map(([name, currency]) => ({
			owner_id: user_id,
			name,
			currency,
			initial_balance: 0,
			icon,
			color
		}))
	);
});

test.afterAll(async () => {
	await deleteRows('movements', IMPORT_EMAIL, sfx);
	await deleteRows('financial_accounts', IMPORT_EMAIL, sfx);
	await deleteRows('categories', IMPORT_EMAIL, sfx);
	await page.close();
});

test('sync fills the inbox and leaves balances alone', async () => {
	const balance = await accountRow();
	const main = page.locator('main');

	await syncNow(/^Listo\. 8 movimientos nuevos\.$/);
	await expect(rows()).toHaveCount(8);
	await expect(main.getByText('FAKE AMIGA')).toHaveCount(2);
	await expect(main.getByText('CAFE DE PRUEBA')).toBeVisible();
	await expect(main.getByText('Ingreso de dinero')).toBeVisible();
	await expect(main.getByText('Transferencia o retiro')).toBeVisible();
	await expect(main.getByText('Pago en comercio')).toBeVisible();
	await expect(main.getByText('Rendimientos')).toHaveCount(2);
	// Credit-card payments never touch the balance; rejected ones never happened.
	await expect(main.getByText('TIENDA CON TARJETA')).toHaveCount(0);
	await expect(main.getByText('PAGO RECHAZADO')).toHaveCount(0);

	// First run: payments from the 30-day backfill.
	const [first] = await searchBegins();
	expect(Date.now() - first).toBeGreaterThan(29 * DAY_MS);
	// The old settlement report is never requested again (it is what made MP send "report ready" emails).
	expect((await calls()).filter((c) => c.path.includes('settlement_report'))).toEqual([]);
	// The existing release config is edited in place by one PUT (answered 400 by the fake if it carries
	// `scheduled` or any key MP does not document as writable): emails emptied, the parser columns added to
	// the user's own, English headers; the user's other writable fields are kept.
	expect((await calls()).filter((c) => c.path.includes('/config')).map((c) => c.method)).toEqual([
		'GET',
		'PUT'
	]);
	const puts = (await (await fake('/__fake/report-config-puts')).json()) as {
		file_name_prefix?: string;
		separator?: string;
		scheduled?: boolean;
		internal_id?: string;
		notification_email_list: string[];
		columns: { key: string }[];
		report_translation: string;
	}[];
	expect(puts).toHaveLength(1);
	expect(puts[0].notification_email_list).toEqual([]);
	expect(puts[0]).not.toHaveProperty('scheduled');
	expect(puts[0]).not.toHaveProperty('internal_id');
	expect(puts[0].file_name_prefix).toBe('user-prefix');
	expect(puts[0].separator).toBe(';');
	// Report creates carry only the dates.
	expect(Object.keys((await creates())[0]).sort()).toEqual(['begin_date', 'end_date']);
	expect(puts[0].report_translation).toBe('en');
	expect(puts[0].columns.map((c) => c.key)).toEqual(
		expect.arrayContaining(['USER_COLUMN', ...PARSER_COLUMNS])
	);
	expect(puts[0].columns.map((c) => c.key)).toHaveLength(
		new Set(puts[0].columns.map((c) => c.key)).size
	);

	// Raw-SQL exception: these keys match the old settlement report so earlier imports dedupe; no UI shows them.
	// A day whose losses outweigh its gains is one debit yield (12,34 + 5,02 - 20,00 = -2,64).
	const yields = await withDb(
		(sql) => sql`select external_key, amount::int as amount, is_credit from import_items
			where user_id = ${userIdOf(sql, IMPORT_EMAIL)}
			and kind = 'yield' order by external_key`
	);
	expect(yields.map((y) => [y.external_key, y.amount, y.is_credit])).toEqual([
		[`yield:${arDaysAgo(14)}`, 264, false],
		[`yield:${arDaysAgo(13)}`, 789, true]
	]);
	const payouts = await withDb(
		(sql) => sql`select external_key, kind from import_items
			where user_id = ${userIdOf(sql, IMPORT_EMAIL)}
			and kind in ('payout', 'merchant_payout') order by external_key`
	);
	expect(payouts.map((p) => [p.external_key, p.kind])).toEqual([
		['payout:9000000004:out', 'payout'],
		['payout:9000000005:out', 'merchant_payout']
	]);

	expect(await accountRow()).toBe(balance);

	await page.goto('/profile/vinculaciones');
	await expect(page.getByRole('link', { name: /Mercado Pago/ })).toContainText(
		es.profile.links.status.linked
	);
});

test('a second sync that times out in the MP queue is retried on the same report, from the last payment', async () => {
	const before = await reportRequests();
	const configBefore = (await configRequests()).length;
	// Ready 8s after its creation: past the 5s report wait of the first sync, before the second one ends.
	await fake('/__fake/report-delay', { ms: 8_000 });
	try {
		await syncNow(
			new RegExp(es.imports.mpSyncError.report_timeout.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
		);
		// Hours later, after a payments-only run that went well: the notice stays and the report is still queued.
		await withDb(
			(sql) => sql`update mp_sync_state set last_error = null, pending_report =
				jsonb_set(pending_report, '{requestedAt}', to_jsonb((pending_report->>'requestedAt')::bigint - 18000000))
				where account_id = (select account_id from mp_connections
					where user_id = ${userIdOf(sql, IMPORT_EMAIL)})`
		);
		await page.reload();
		const notice = page.getByText(es.imports.mpSyncError.report_timeout);
		await expect(notice).toBeVisible();
		await fake('/__fake/report-delay', { ms: 0 });
		await untilRun(async () => {
			await gotoHydrated(page, '/imports');
			await page.getByRole('button', { name: 'Sincronizar' }).click();
		});
		await page.reload();
		await expect(notice).toHaveCount(0);
	} finally {
		await fake('/__fake/report-delay', { ms: 0 });
	}
	expect(await reportRequests()).toBe(before + 1);
	await expect(rows()).toHaveCount(8);
	// The config is already clean: only GETs, no PUT.
	const methods = (await configRequests()).slice(configBefore).map((c) => c.method);
	expect(methods.length).toBeGreaterThan(0);
	expect(methods.every((m) => m === 'GET')).toBe(true);
	// The newest imported payment is 11 days old; the search restarts there minus 3 days of overlap.
	const age = Date.now() - (await searchBegins()).at(-1)!;
	expect(age).toBeGreaterThan(13 * DAY_MS);
	expect(age).toBeLessThan(15 * DAY_MS);
});

test('every MP call carries a token the fake issued, and no page shows it', async () => {
	const all = await calls();
	expect(all.length).toBeGreaterThan(0);
	// The fake answers 401 to any bearer it did not issue, so the syncs above prove the stored token works.
	for (const c of all) expect(c.authorization).toMatch(BEARER_RE);
	for (const path of [MP_PATH, '/imports', '/profile', '/profile/vinculaciones']) {
		await page.goto(path);
		expect(await page.content()).not.toContain('APP_USR');
	}
});

test('approving a payment keeps its exact cents, time of day and moves the balance', async () => {
	const before = await balanceOf('Mercado Pago');
	await openItem(page, 'FAKE AMIGA', '$1.235');
	await expect(drawer().getByText('FAKE AMIGA').first()).toBeVisible();
	// The time of day travels with the item.
	await expect(drawer().getByText(/10:15/)).toBeVisible();
	await expect(page.getByRole('radio', { name: 'Ingreso' })).toBeChecked();
	// The fixture names are padded with spaces; the prefilled title must be trimmed.
	await expect(page.locator('input[name="description"]')).toHaveValue('FAKE AMIGA');
	await page.locator('input[name="description"]').fill(AMIGA_DESC);
	await pick(page, 'Categoría', CATEGORY);
	await expect(rememberBox()).not.toBeChecked();
	await rememberBox().check();
	await approve().click();
	await flash('Movimiento aprobado.');
	await expect(drawer()).toHaveCount(0);
	await expect(rows().filter({ hasText: '$1.235' })).toHaveCount(0);

	const [href] = await findMovements(page, AMIGA_DESC);
	expect(href).toMatch(MOVEMENT_DETAIL_RE);
	await gotoHydrated(page, href);
	await expect(page.getByRole('dialog').locator('input[name="amount"]')).toHaveValue('1.234,56');
	// Saving another field re-validates the whole movement: the stored cents must not be rejected.
	await editDescription(href, `${AMIGA_DESC} editado`);
	await gotoHydrated(page, href);
	await expect(page.getByRole('dialog').locator('input[name="amount"]')).toHaveValue('1.234,56');
	await editDescription(href, AMIGA_DESC);

	// Whole-peso display: the delta of the rounded balances is within a peso of the exact one.
	expect(Math.abs((await balanceOf('Mercado Pago')) - before - 1234.56)).toBeLessThanOrEqual(1);
});

test('a remembered rule suggests the category for the next item', async () => {
	await page.goto('/imports');
	const row = rows().filter({ hasText: AMIGA_DESC });
	await expect(row).toHaveCount(1);
	await expect(row).toContainText(CATEGORY);
	await row.getByRole('link').click();
	await expect(drawer()).toBeVisible();
	await expect(page.locator('input[name="description"]')).toHaveValue(AMIGA_DESC);
	await expect(page.getByRole('radio', { name: 'Ingreso' })).toBeChecked();
	await expect(page.getByRole('button', { name: /Categoría/ })).toContainText(CATEGORY);
	// Prefilled by a rule, the box still starts unchecked.
	await expect(rememberBox()).not.toBeChecked();
});

test('a sync auto-approves recognized items, and one undone stays for review on the next sync', async () => {
	const before = await balanceOf('Mercado Pago');
	const status = page.getByRole('status');
	// A short report wait keeps the run visible, so the page itself shows how it ended.
	await fake('/__fake/report-delay', { ms: 3_000 });
	try {
		await gotoHydrated(page, '/imports');
		await page.getByRole('button', { name: 'Sincronizar' }).click();
		await expect(status).toContainText('Sincronizando');
		await expect(status).toHaveText(/^Listo\. .*, 1 aprobado automáticamente\.$/, {
			timeout: SYNC_WAIT.timeout
		});
	} finally {
		await fake('/__fake/report-delay', { ms: 0 });
	}
	// The remembered counterparty is approved; an unknown item stays for review.
	await expect(rows().filter({ hasText: AMIGA_DESC })).toHaveCount(0);
	await expect(rows().filter({ hasText: 'CAFE DE PRUEBA' })).toHaveCount(1);
	const approved = await amigaItem();
	expect(approved.status).toBe('approved');
	expect(approved.movementId).not.toBeNull();
	expect(Math.abs((await balanceOf('Mercado Pago')) - before - 800.5)).toBeLessThanOrEqual(1);

	await gotoHydrated(page, '/imports');
	const auto = autoRows().filter({ hasText: AMIGA_DESC });
	await expect(auto).toContainText(CATEGORY);
	await auto.getByRole('button', { name: /Deshacer/ }).click();
	await flash('Aprobación deshecha. Quedó para revisar.');
	await expect(auto).toHaveCount(0);
	expect(await amigaItem()).toMatchObject({
		status: 'pending',
		movementId: null,
		n: approved.n - 1
	});
	expect(await balanceOf('Mercado Pago')).toBe(before);

	// Undone once, never auto-approved again: still suggested for a manual approval.
	await syncNow();
	expect(await amigaItem()).toMatchObject({ status: 'pending', movementId: null });
	await expect(rows().filter({ hasText: AMIGA_DESC })).toContainText(CATEGORY);
	await expect(autoRows()).toHaveCount(0);
});

test('discarding an item removes it for good', async () => {
	await openItem(page, 'CAFE DE PRUEBA');
	await drawer().getByRole('button', { name: 'Descartar' }).click();
	await expect(page.getByRole('alertdialog')).toContainText('no vuelve a aparecer');
	await page.getByRole('alertdialog').getByRole('button', { name: 'Descartar' }).click();
	await flash('Movimiento descartado.');
	await expect(rows().filter({ hasText: 'CAFE DE PRUEBA' })).toHaveCount(0);

	await syncNow();
	await expect(rows().filter({ hasText: 'CAFE DE PRUEBA' })).toHaveCount(0);
	await expect(rows().filter({ hasText: '$1.235' })).toHaveCount(0);
});

test('approving a payout as a transfer moves both balances', async () => {
	const [mpBefore, secondBefore] = [await balanceOf('Mercado Pago'), await balanceOf(SECOND)];
	await openItem(page, 'Transferencia o retiro');
	await expect(drawer().getByText(/15:00/)).toBeVisible();
	await expect(page.getByRole('radio', { name: 'Transf.' })).toBeChecked();
	await expect(rememberBox()).toHaveCount(0);
	await page.locator('input[name="description"]').fill(PAYOUT_DESC);
	await pick(page, 'Destino', SECOND);
	await approve().click();
	await flash('Movimiento aprobado.');

	expect(await balanceOf('Mercado Pago')).toBe(mpBefore - 5000);
	expect(await balanceOf(SECOND)).toBe(secondBefore + 5000);
});

test('approving without remembering leaves the other yield unsuggested', async () => {
	// 7,89 renders as "$8"; the "Rendimientos" filter keeps the "$801" FAKE AMIGA row out.
	await openItem(page, 'Rendimientos', '$8');
	await page.locator('input[name="description"]').fill(YIELD_DESC);
	await page.getByRole('radio', { name: 'Ingreso' }).check({ force: true });
	await pick(page, 'Categoría', CATEGORY);
	await expect(rememberBox('Rendimientos')).toBeVisible();
	await expect(rememberBox()).not.toBeChecked();
	await approve().click();
	await flash('Movimiento aprobado.');
	const other = rows().filter({ hasText: 'Rendimientos' });
	await expect(other).toHaveCount(1);
	await expect(other.getByRole('button', { name: es.imports.inbox.approve })).toHaveCount(0);

	await openItem(page, 'Rendimientos');
	// The remaining yield day lost money: a debit, so it defaults to Gasto.
	await expect(page.getByRole('radio', { name: 'Gasto' })).toBeChecked();
	await expect(page.locator('input[name="description"]')).toHaveValue('Rendimientos');
});

/** The pending-or-approved FAKE AMIGA item that still carries the remembered rule, and its movement. */
const amigaItem = () =>
	withDb(async (sql) => {
		const [item] = await sql`select id, status, movement_id from import_items
			where user_id = ${userIdOf(sql, IMPORT_EMAIL)}
			and counterparty_nickname ilike '%FAKE AMIGA%' and amount = 80050`;
		const [m] = await sql`select count(*)::int as n from movements
			where description = ${AMIGA_DESC}
			and user_id = ${userIdOf(sql, IMPORT_EMAIL)}`;
		return { status: item.status as string, movementId: item.movement_id as string | null, n: m.n };
	});

const amigaItemId = () =>
	withDb(async (sql) => {
		const [item] = await sql`select id from import_items
			where user_id = ${userIdOf(sql, IMPORT_EMAIL)}
			and counterparty_nickname ilike '%FAKE AMIGA%' and amount = 80050`;
		return item.id as string;
	});

/** Quick "Aprobar" on the suggested FAKE AMIGA row; the Deshacer toast stays up. */
async function quickApprove() {
	await gotoHydrated(page, '/imports');
	await rows().filter({ hasText: AMIGA_DESC }).getByRole('button', { name: 'Aprobar' }).click();
	await flash('Movimiento aprobado.');
	await expect(rows().filter({ hasText: AMIGA_DESC })).toHaveCount(0);
}

test('Deshacer of a quick approve returns the item to pending, and fails once its movement was edited', async () => {
	const before = await amigaItem();
	expect(before).toMatchObject({ status: 'pending', movementId: null });
	const balance = await balanceOf('Mercado Pago');

	await quickApprove();
	const approved = await amigaItem();
	expect(approved).toMatchObject({ status: 'approved', n: before.n + 1 });
	expect(approved.movementId).not.toBeNull();

	await page.getByRole('button', { name: 'Deshacer' }).click();
	await expect(rows().filter({ hasText: AMIGA_DESC })).toHaveCount(1);
	expect(await amigaItem()).toEqual(before);
	expect(await balanceOf('Mercado Pago')).toBe(balance);

	// Approved again, then its movement edited (the toast is gone once we leave the inbox): undo fails.
	await quickApprove();
	const { movementId } = await amigaItem();
	const href = (await findMovements(page, AMIGA_DESC)).find((h) => h.endsWith(movementId!))!;
	await editDescription(href, `${AMIGA_DESC} editado`);

	const undo = async () => post(page, '/imports?/undoApprove', { id: await amigaItemId() }, true);
	expect(await (await undo()).text()).toContain('"failure"');
	// The edit remains and nothing was undone.
	// A reload of the parent drops the drawer: reopen it from its URL.
	await gotoHydrated(page, href);
	await expect(page.getByRole('dialog').locator('input[name="description"]')).toHaveValue(
		`${AMIGA_DESC} editado`
	);
	expect(await amigaItem()).toMatchObject({ status: 'approved', movementId, n: before.n });

	// Put the description back, clear the edit stamp, and undo, ending where we began.
	await editDescription(href, AMIGA_DESC);
	await withDb((sql) => sql`update movements set updated_at = created_at where id = ${movementId}`);
	expect(await (await undo()).text()).toContain('"success"');
	expect(await amigaItem()).toEqual(before);
});

test('bulk approve creates the suggested movements with exact amounts', async () => {
	const before = await balanceOf('Mercado Pago');
	await gotoHydrated(page, '/imports');
	await page.getByRole('button', { name: 'Aprobar 1 sugerido' }).click();
	await page.getByRole('alertdialog').getByRole('button', { name: 'Aprobar' }).click();
	await flash('Se aprobó 1 movimiento.');
	// Only the remembered counterparty was suggested; the payouts never offered a rule.
	await expect(rows()).toHaveCount(3);
	await expect(rows().filter({ hasText: 'Ingreso de dinero' })).toHaveCount(1);
	await expect(rows().filter({ hasText: 'Pago en comercio' })).toHaveCount(1);
	await expect(rows().filter({ hasText: 'Rendimientos' })).toHaveCount(1);

	const amounts: string[] = [];
	for (const [desc, count] of [
		[AMIGA_DESC, 2],
		[YIELD_DESC, 1]
	] as const) {
		const hrefs = await findMovements(page, desc);
		expect(hrefs).toHaveLength(count);
		for (const href of hrefs) {
			await gotoHydrated(page, href);
			amounts.push(await page.getByRole('dialog').locator('input[name="amount"]').inputValue());
		}
	}
	expect(amounts.sort()).toEqual(['1.234,56', '7,89', '800,50'].sort());

	// Whole-peso display: only FAKE AMIGA 800,50 (the 7,89 yield was approved before `before`).
	expect(Math.abs((await balanceOf('Mercado Pago')) - before - 800.5)).toBeLessThanOrEqual(1);

	await page.goto('/imports');
	await expect(page.getByRole('button', { name: /sugerido/ })).toHaveCount(0);
});

/** Opens movement `href`'s drawer, sets its description and saves it with Guardar. */
async function editDescription(href: string, description: string) {
	await gotoHydrated(page, href);
	const drawer = page.getByRole('dialog');
	await drawer.locator('input[name="description"]').fill(description);
	await save(drawer).click();
	await expect(drawer).toBeHidden();
	await expect(page.getByText(es.common.amount.arsWhole)).toHaveCount(0);
}

const creates = async () => (await (await fake('/__fake/report-creates')).json()) as object[];
const reportBegins = async () => (await (await fake('/__fake/report-begins')).json()) as string[];

/** Sets "Importar desde" to `ymd` in Vinculaciones and saves it. */
async function importFrom(ymd: string) {
	await gotoHydrated(page, LINKS_PATH);
	await pickDate(page, 'Importar desde', ymd);
	await saveInPlace(page);
}

const lastRunAt = () =>
	withDb(async (sql) => {
		const [r] = await sql`select last_run_at from mp_sync_state
			where account_id = (select account_id from mp_connections
				where user_id = ${userIdOf(sql, IMPORT_EMAIL)})`;
		return (r.last_run_at as Date).getTime();
	});

/** Runs `start`, then waits for the sync it kicked off to finish (last_run_at moves). */
async function untilRun(start: () => Promise<unknown>) {
	const prev = await lastRunAt();
	await start();
	await expect.poll(lastRunAt, SYNC_WAIT).toBeGreaterThan(prev);
}

test('"Importar desde" out of range is refused; earlier backfills from that day, later drops older pending items; approved or rejected items never change', async () => {
	const approved = (await findMovements(page, AMIGA_DESC)).length;
	const approvedStay = async () =>
		expect(await findMovements(page, AMIGA_DESC)).toHaveLength(approved);

	// The calendar cannot reach these days: post the action the way the picker would. Nothing runs.
	await page.goto('/imports');
	const inbox = await rows().count();
	let searches = (await searchBegins()).length;
	for (const from of [arDaysAgo(366), arDaysAgo(-2)]) {
		const res = await post(page, `${LINKS_PATH}?/importFrom`, { from }, true);
		expect(await res.text()).toContain('"failure"');
	}
	await page.goto('/imports');
	await expect(rows()).toHaveCount(inbox);
	expect((await searchBegins()).length).toBe(searches);

	// Earlier: drop the pending items so the backfill visibly brings them back.
	const from = arDaysAgo(60);
	let reports = (await reportBegins()).length;
	await withDb(
		(sql) => sql`delete from import_items where status = 'pending'
		and user_id = ${userIdOf(sql, IMPORT_EMAIL)}`
	);
	await untilRun(() => importFrom(from));
	await page.goto('/imports');
	await expect(rows()).toHaveCount(3);
	// The discarded item never comes back.
	await expect(rows().filter({ hasText: 'CAFE DE PRUEBA' })).toHaveCount(0);
	await approvedStay();
	expect(appDay((await searchBegins())[searches])).toBe(from);
	// Reports go in 31-day chunks: the first starts on the chosen local day (03:00Z).
	expect((await reportBegins())[reports]).toBe(`${from}T03:00:00Z`);

	// Earlier still: a backfill again, and approved or rejected items stay as they were.
	await untilRun(() => importFrom(arDaysAgo(90)));
	await page.goto('/imports');
	await expect(rows()).toHaveCount(3);
	await expect(rows().filter({ hasText: 'CAFE DE PRUEBA' })).toHaveCount(0);
	await approvedStay();
	await page.goto(LINKS_PATH);
	await expect(page.locator('input[name="from"]')).toHaveValue(arDaysAgo(90));

	// Later (today): every pending item is older, so the inbox empties; approved movements stay.
	const today = arDaysAgo(0);
	const todayStart = Date.parse(`${today}T03:00:00Z`);
	await importFrom(today);
	await expect(page.locator('input[name="from"]')).toHaveValue(today);
	await expect(async () => {
		await page.goto('/imports');
		await expect(rows()).toHaveCount(0);
	}).toPass(SYNC_WAIT);
	await approvedStay();

	// The next sync never searches before it.
	searches = (await searchBegins()).length;
	reports = (await reportBegins()).length;
	await untilRun(async () => {
		await gotoHydrated(page, '/imports');
		await page.getByRole('button', { name: 'Sincronizar' }).click();
	});
	expect((await searchBegins()).slice(searches).every((b) => b >= todayStart)).toBe(true);
	expect((await searchBegins()).length).toBeGreaterThan(searches);
	expect((await reportBegins()).slice(reports).every((b) => Date.parse(b) >= todayStart)).toBe(
		true
	);

	// Put the window back so the tests below see the older items again.
	await untilRun(() => importFrom(arDaysAgo(60)));
	await page.reload();
	await expect(page.locator('input[name="from"]')).toHaveValue(arDaysAgo(60));
});

test('a callback with a tampered state is rejected', async ({ page: demo }) => {
	// The demo user has no link. Starts a real linking (the browser gets the state cookie) but never follows
	// it to Mercado Pago: the callback then arrives with a state this browser was never given.
	const start = await demo.request.post(`${MP_PATH}?/connect`, {
		headers: { origin: BASE_URL },
		form: {},
		maxRedirects: 0
	});
	expect(start.ok()).toBe(true);
	await demo.goto(`${MP_PATH}/callback?code=TG-forged&state=tampered`);
	await expect(demo).toHaveURL(/error=state/);
	await expect(
		demo.getByRole('button', { name: es.profile.linkAction.connect, exact: true })
	).toBeVisible();
});

test('the receiving account must be an active ARS account of the user', async () => {
	for (const accountId of [
		await idByName('financial_accounts', OTHER_EMAIL, 'Otra cuenta pesos'),
		await idByName('financial_accounts', IMPORT_EMAIL, USD_ACCOUNT)
	]) {
		const res = await post(page, `${MP_PATH}?/account`, { accountId }, true);
		expect(await res.json()).toMatchObject({ type: 'failure', status: 400 });
	}
	await page.goto(MP_PATH);
	await expect(page.getByRole('button', { name: /Entra en/ })).toContainText('Mercado Pago');
});

test('an expired token is refreshed silently and the sync still works', async () => {
	const tokens = async () => new Set((await calls()).map((c) => c.authorization));
	const before = await tokens();
	await fake('/__fake/expire', {});
	await syncNow();
	const after = await tokens();
	expect([...after].filter((t) => !before.has(t))).not.toHaveLength(0);
	// No status at all is also fine: the page only shows one when it saw the run in progress.
	await expect(page.getByRole('status').filter({ hasText: 'No se pudo sincronizar' })).toHaveCount(
		0
	);
	await expect(page.getByRole('button', { name: 'Sincronizar' })).toBeVisible();
});

test('a revoked connection asks to reconnect in Perfil and in the inbox', async () => {
	await fake('/__fake/revoke', {});
	await page.goto('/imports');
	await Promise.all([
		page.waitForResponse((r) => r.request().method() === 'POST' && r.url().includes('/imports')),
		page.getByRole('button', { name: 'Sincronizar' }).click()
	]);
	await expect(async () => {
		await page.reload();
		await expect(page.getByRole('link', { name: 'Reconectar' })).toBeVisible();
	}).toPass(SYNC_WAIT);
	await expect(page.getByRole('button', { name: 'Sincronizar' })).toHaveCount(0);
	// The status capitalises the catalogue fragment ("Hay que volver a vincular …").
	await expect(page.getByRole('status')).toContainText(es.imports.mpSyncError.reconnect, {
		ignoreCase: true
	});
	// The items already imported stay listed.
	await expect(rows().first()).toBeVisible();

	await page.goto('/profile/vinculaciones');
	await expect(page.getByRole('link', { name: /Mercado Pago/ })).toContainText(
		es.profile.links.status.reconnect
	);
	await page.goto(MP_PATH);
	await expect(
		page.getByRole('button', { name: es.profile.linkAction.reconnect, exact: true })
	).toBeVisible();
});

const configRequests = async () => (await calls()).filter((c) => c.path.endsWith('/config'));
// Every column the release CSV parser reads.
const PARSER_COLUMNS = [
	'DATE',
	'SOURCE_ID',
	'EXTERNAL_REFERENCE',
	'RECORD_TYPE',
	'DESCRIPTION',
	'NET_CREDIT_AMOUNT',
	'NET_DEBIT_AMOUNT',
	'TRANSACTION_DATE'
];

test('another user links their own account, without a release report configuration, and sees only their own inbox', async ({
	browser
}) => {
	await page.goto('/imports');
	const mine = (await rows().first().getByRole('link').first().getAttribute('href'))!;
	await fake('/__fake/report-config', { configured: false });
	const p = await browser.newPage(signedInAs(OTHER_EMAIL));
	try {
		await link(p, 'Otra cuenta pesos');
		await gotoHydrated(p, '/imports');
		await Promise.all([
			p.waitForResponse((r) => r.request().method() === 'POST' && r.url().includes('/imports')),
			p.getByRole('button', { name: 'Sincronizar' }).click()
		]);
		await expect(async () => {
			await p.reload();
			await expect(syncLine(p, SYNCED)).toBeVisible();
		}).toPass(SYNC_WAIT);
		// Their own full import (the fake serves the same payments), not the importer's current inbox.
		await expect(p.locator('[role="list"] > [role="listitem"]')).toHaveCount(8);
		expect((await p.goto(mine))!.status()).toBe(404);
	} finally {
		await fake('/__fake/report-config', { configured: true });
		// Leave `otro` as the other specs expect: no items, no connection.
		await post(p, '/dev/mp-reset');
		await p.close();
	}
	const posts = (await (await fake('/__fake/report-config')).json()) as {
		display_timezone: string;
		columns: { key: string }[];
		notification_email_list: string[];
	}[];
	expect(posts).toHaveLength(1);
	// Buenos Aires day boundaries, only the columns the parser reads, nobody notified.
	expect(posts[0].display_timezone).toBe('GMT-03');
	expect(posts[0].columns.map((c) => c.key)).toEqual(PARSER_COLUMNS);
	expect(posts[0].notification_email_list).toEqual([]);
	// The config GET 404s, then the config is created; an existing one is never POSTed over.
	expect((await configRequests()).slice(-2).map((c) => c.method)).toEqual(['GET', 'POST']);
});

test('disconnecting removes the link and the inbox keeps only the pending items', async () => {
	await gotoHydrated(page, MP_PATH);
	await page.getByRole('button', { name: es.profile.linkAction.disconnect, exact: true }).click();
	await expect(page.getByRole('alertdialog')).toContainText('revocar el acceso');
	await page
		.getByRole('alertdialog')
		.getByRole('button', { name: es.profile.linkAction.disconnect, exact: true })
		.click();
	await expect(
		page.getByRole('button', { name: es.profile.linkAction.connect, exact: true })
	).toBeVisible();

	// Disconnecting keeps the imported items: the inbox still lists them, without a sync line.
	await page.goto('/imports');
	await expect(page).toHaveURL(/\/imports$/);
	await expect(rows().first()).toBeVisible();
	await expect(page.getByRole('button', { name: 'Sincronizar' })).toHaveCount(0);
	await page.goto('/profile/vinculaciones');
	await expect(page.getByRole('link', { name: /Mercado Pago/ })).toContainText(
		es.profile.links.status.unlinked
	);
});

test('users without a connection are sent to link', async ({ page: demo }) => {
	await demo.goto('/imports');
	await expect(demo).toHaveURL(/\/profile\/vinculaciones$/);
	await expect(demo.getByRole('link', { name: /Mercado Pago/ })).toContainText(
		es.profile.links.status.unlinked
	);
});
