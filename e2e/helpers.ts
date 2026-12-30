// Shared constants and steps for the E2E specs.
import { expect, request, test, type Locator, type Page } from '@playwright/test';
import { hashPassword } from 'better-auth/crypto';
import postgres from 'postgres';
import { es } from '../src/lib/copy/es';
import { insertPasswordUser } from '../scripts/lib/users.js';
import { appDay, appOffset, authFile, BASE_URL, FAKE_GMAIL, SEED_PASSWORD } from './fakes.js';

// Seeded users besides the demo user (SEED_EMAIL), same password (scripts/seed.js):
// - OTHER_EMAIL: USD "Otra cuenta", ARS "Otra cuenta pesos", category "Ajena", USD rule "Regla ajena".
// - IMPORT_EMAIL: owner of the Mercado Pago import account.
// - GALICIA_EMAIL: ARS "Caja pesos" and USD "Caja dólares", for the Banco Galicia statements.
// - ALERTS_EMAIL: ARS "Pesos Visa A", USD "Dolares Visa A", expense category "Compras Visa" (gmail-alerts.e2e.ts only).
// - ALERTS_B_EMAIL: ARS "Pesos Visa B" (gmail-alerts.e2e.ts only).
// - CARD_EMAIL: ARS "Pesos Tarjeta", USD "Dolares Tarjeta", expense category "Compras Tarjeta" (card-matching.e2e.ts only).
export {
	OTHER_EMAIL,
	IMPORT_EMAIL,
	GALICIA_EMAIL,
	ALERTS_EMAIL,
	ALERTS_B_EMAIL,
	CARD_EMAIL
} from '../scripts/lib/seed-identities.js';
export { BASE_URL, SEED_EMAIL, SEED_PASSWORD } from './fakes.js';

/** `test.use` / `browser.newContext` options: start signed in as a seeded user (by email) or a `newUser` (by key). */
export const signedInAs = (user: string) => ({ storageState: authFile(user) });

/** `test.use` options: start signed out. */
export const SIGNED_OUT = { storageState: { cookies: [], origins: [] } };

export const PHONE = { width: 390, height: 844 };

/** A movement detail URL (no trailing path). */
export const MOVEMENT_DETAIL_RE = /\/movements\/[0-9a-f-]{36}$/;

export const WHOLE_PESOS_ERROR = es.common.amount.arsWhole;

/** Today in the app time zone, as YYYY-MM-DD. */
export const todayInAppTz = () => appDay(Date.now());

/**
 * Waits until the current document has hydrated: the root layout sets `data-hydrated` on <html> once
 * it mounts. Use it before a JS-only control (drawer, picker, enhanced form) after a full page load.
 * Returns at once without JavaScript, where nothing hydrates.
 */
export async function waitForHydration(page: Page) {
	if (await page.evaluate(() => matchMedia('(scripting: none)').matches)) return;
	await page.locator('html[data-hydrated]').waitFor({ state: 'attached' });
}

/**
 * Waits until the topmost drawer is open and has finished sliding in. A click aimed at a row of a moving panel
 * can land outside it, on the scrim, and close it. It also outlasts the drawer's initial focus (a frame after it
 * mounts), which can send the text of a `fill` already under way to another input.
 */
async function waitForDrawer(page: Page) {
	const dialog = page.getByRole('dialog').last();
	await dialog.waitFor();
	// Its own animations only: one inside it (a spinner) may never finish. allSettled: a cancelled one rejects.
	// Two frames first: a drawer that has just mounted is visible before its animation exists.
	await dialog.evaluate(async (el) => {
		const frame = () => new Promise(requestAnimationFrame);
		await frame();
		await frame();
		await Promise.allSettled(el.getAnimations().map((a) => a.finished));
	});
}

/**
 * Opens `url` and waits for hydration (see `waitForHydration`) and, for a drawer route, for its drawer: the
 * server redirects it to its parent with `?drawer=`, and the client opens the drawer after hydrating.
 */
export async function gotoHydrated(page: Page, url: string) {
	const response = await page.goto(url);
	await waitForHydration(page);
	// The response's URL, not the page's: the client strips the param.
	if (response && new URL(response.url()).searchParams.has('drawer')) await waitForDrawer(page);
}

/** Fills and submits the login form without checking the outcome. */
export async function submitLogin(page: Page, email: string, password = SEED_PASSWORD) {
	await gotoHydrated(page, '/login');
	await page.getByLabel('Email').fill(email);
	await page.getByLabel('Contraseña', { exact: true }).fill(password);
	await page.getByRole('button', { name: es.auth.login.submit }).click();
}

/**
 * Signs `email` in by posting the login form (no UI; Better Auth's own sign-in endpoint is rate limited
 * per path in e2e) and saves the session for `signedInAs(key)`.
 */
export async function saveSession(email: string, key = email) {
	// Its own empty state: in a worker, request contexts inherit the project storageState (this very file).
	const api = await request.newContext({
		baseURL: BASE_URL,
		storageState: SIGNED_OUT.storageState
	});
	const res = await api.post('/login?/login', {
		form: { email, password: SEED_PASSWORD },
		headers: { origin: BASE_URL, accept: 'text/html' },
		maxRedirects: 0
	});
	expect(res.headers().location, await res.text()).toBe('/');
	await api.storageState({ path: authFile(key) });
	await api.dispose();
}

/**
 * A fresh verified user (seed password) inserted straight into the DB, for a spec whose figures no other spec
 * may touch (sign-up itself is tested in auth.e2e.ts). Signed in and saved for `test.use(signedInAs(key))`.
 */
export async function newUser(key: string, name = key) {
	const email = `e2e+${key}-${Date.now()}@gastar.local`;
	const passwordHash = await hashPassword(SEED_PASSWORD);
	const id: string = await withDb((sql) => insertPasswordUser(sql, { name, email, passwordHash }));
	await saveSession(email, key);
	return { id, email };
}

/** Sets the currency cookie Inicio, Plan and Reportes read. */
export const setCurrencyCookie = (page: Page, value: string) =>
	page.context().addCookies([{ name: 'currency', value, url: BASE_URL }]);

/** Opens the Filtros drawer of a list page and returns its dialog. */
export async function openFilters(page: Page) {
	await page.getByRole('button', { name: /^Filtros/ }).click();
	const dialog = page.getByRole('dialog');
	await expect(dialog).toBeVisible();
	return dialog;
}

/** Chooses `name` in the JS picker dialog (OptionPicker options or CategoryPicker rows) opened by the button whose name matches `legend`. */
export async function pick(page: Page, legend: string, name: string) {
	await page.getByRole('button', { name: new RegExp(legend) }).click();
	// Pickers stack over the drawer they were opened from: the last dialog is the topmost.
	await page.getByRole('dialog').last().getByText(name, { exact: true }).click();
}

/** Sets the calendar's native month and year selects (option values are the numbers). */
async function pickMonthYear(dialog: Locator, ymd: string) {
	const [y, m] = ymd.split('-').map(Number);
	await dialog.getByLabel('Año', { exact: true }).selectOption(String(y));
	await dialog.getByLabel('Mes', { exact: true }).selectOption(String(m));
}

/** Picks `ymd` (YYYY-MM-DD) in the calendar dialog opened by the button whose name matches `label`. */
export async function pickDate(page: Page, label: string, ymd: string) {
	await page.getByRole('button', { name: new RegExp(label) }).click();
	const dialog = page.getByRole('dialog');
	await pickMonthYear(dialog, ymd);
	await dialog.locator(`[data-bits-day][data-value="${ymd}"]`).click();
}

/** Picks `ymd` in the movement date drawer (Fecha > Otra fecha > month arrows > calendar day). */
export async function pickMovementDate(page: Page, ymd: string) {
	await page.getByRole('button', { name: /^Fecha/ }).click();
	const dialog = page.getByRole('dialog').last();
	if ((await dialog.locator('[data-bits-day]').count()) === 0)
		await dialog.getByRole('button', { name: 'Otra fecha' }).click();
	// The heading carries the shown month as data-month="YYYY-MM"; step to the target with the arrows.
	const heading = dialog.locator('[data-month]');
	const months = (ym: string) => Number(ym.slice(0, 4)) * 12 + Number(ym.slice(5, 7));
	const steps = months(ymd) - months((await heading.getAttribute('data-month'))!);
	const arrow = dialog.getByRole('button', { name: steps < 0 ? 'Mes anterior' : 'Mes siguiente' });
	for (let i = 0; i < Math.abs(steps); i++) await arrow.click();
	await expect(heading).toHaveAttribute('data-month', ymd.slice(0, 7));
	await dialog.locator(`[data-bits-day][data-value="${ymd}"]`).click();
}

/** Types `rate` into the Cotización field of the new-movement form. */
export async function fillRate(page: Page, rate: string) {
	await page.getByRole('textbox', { name: 'Cotización' }).fill(rate);
}

/** Saves a settings page with Guardar and waits for its toast. */
export async function saveInPlace(page: Page) {
	await page.getByRole('button', { name: 'Guardar', exact: true }).click();
	await expect(page.getByText(es.ui.saved)).toBeVisible();
}

/** Opens the new-movement form and fills it (JS pickers); the caller submits. */
export async function fillMovement(
	page: Page,
	o: {
		type: 'Ingreso' | 'Gasto' | 'Transferencia';
		amount: string;
		description: string;
		account: string;
		category?: string;
		destination?: string;
		rate?: string;
		date?: string;
	}
) {
	await gotoHydrated(page, '/movements/new');
	await page.getByRole('radio', { name: o.type === 'Transferencia' ? 'Transf.' : o.type }).check();
	if (o.date !== undefined) await pickMovementDate(page, o.date);
	await page.locator('input[name="amount"]').fill(o.amount);
	await page.locator('input[name="description"]').fill(o.description);
	await pick(page, o.destination ? 'Desde' : 'Cuenta', o.account);
	if (o.category) await pick(page, 'Categoría', o.category);
	if (o.destination) await pick(page, 'Hacia', o.destination);
	if (o.rate !== undefined) await fillRate(page, o.rate);
}

/** Picks a day of the month in the "Día del mes" drawer of a rule form. */
export async function pickDay(page: Page, day: string) {
	await page.getByRole('button', { name: /^Día del mes/ }).click();
	await page.getByRole('dialog').getByRole('button', { name: day, exact: true }).click();
}

/** Opens the new-rule form and fills it (JS pickers); the caller submits. */
export async function fillRule(
	page: Page,
	o: {
		description: string;
		amount: string;
		day: string;
		account: string;
		category: string;
		type?: 'income' | 'outcome';
	}
) {
	await gotoHydrated(page, `/plan/recurring/new${o.type === 'income' ? '?type=income' : ''}`);
	await page.locator('input[name="description"]').fill(o.description);
	await page.locator('input[name="amount"]').fill(o.amount);
	await pickDay(page, o.day);
	await pick(page, 'Cuenta', o.account);
	await pick(page, 'Categoría', o.category);
}

/** Picks an Ahorro list row (and, for "Otro", unit and value); the caller saves (Siguiente / Guardar). */
export async function fillSavings(
	page: Page,
	o: { option: 'Nada' | '10%' | '20%' | 'Otro'; value?: string; unit?: '%' | '$' | 'US$' }
) {
	await page.getByRole('button', { name: new RegExp('^' + o.option.replace('%', ' %')) }).click();
	if (o.option !== 'Otro') return;
	if (o.unit) await page.getByRole('radio', { name: o.unit, exact: true }).click();
	await page.locator('input[name="savingsValue"]').fill(o.value ?? '');
}

/**
 * Posts a form to `path` (a page or `<page>?/<action>`) the way a no-JS form would, or with `enhanced` the way
 * an enhanced form does (the action's JSON result, never an HTML page); never throws on a 4xx.
 */
export const post = (
	page: Page,
	path: string,
	form: Record<string, string> = {},
	enhanced = false
) =>
	page.request.post(path, {
		form,
		headers: {
			origin: BASE_URL,
			...(enhanced ? { 'x-sveltekit-action': 'true' } : { accept: 'text/html' })
		}
	});

/** Detail URLs of the movements a /movements search for `query` lists. */
export async function findMovements(page: Page, query: string, currency?: 'ARS' | 'USD') {
	const filter = currency ? `&currency=${currency}` : '';
	// all=1: the list defaults to this month, and the movements may be dated anywhere.
	await page.goto(`/movements?q=${encodeURIComponent(query)}${filter}&all=1`);
	const hrefs = await page
		.locator('a[href*="movements/"]')
		.evaluateAll((els) => els.map((el) => (el as HTMLAnchorElement).href));
	return hrefs.filter((h) => MOVEMENT_DETAIL_RE.test(h));
}

/** The last path segment (an entity id) of a link. */
export const linkId = (link: Locator) =>
	link.evaluate((a: HTMLAnchorElement) => a.pathname.split('/').pop()!);

/** Path + query of a link as the browser resolves it (SSR hrefs are relative). */
export const pathOf = (link: Locator) =>
	link.evaluate((a: HTMLAnchorElement) => a.pathname + a.search);

/**
 * Call once per spec file: returns `unique(prefix, ...tables)`, a `${prefix} ${Date.now()}` name whose
 * `email` rows of `tables` (default movements) are deleted after each test (any row containing the name).
 */
export function cleanupAfterEach(email: string) {
	const made: [Table, string][] = [];
	test.afterEach(async () => {
		// COLUMNS order: movements first, accounts and categories with movements cannot go.
		const order = Object.keys(COLUMNS);
		made.sort(([a], [b]) => order.indexOf(a) - order.indexOf(b));
		for (const [table, name] of made.splice(0)) await deleteRows(table, email, name);
	});
	return (prefix: string, ...tables: Table[]) => {
		const name = `${prefix} ${Date.now()}`;
		for (const table of tables.length ? tables : ['movements' as const]) made.push([table, name]);
		return name;
	};
}

/** How many times the new-movement `legend` picker offers `name` (archived accounts and categories are left out). */
export async function pickerOffers(page: Page, legend: 'Cuenta' | 'Categoría', name: string) {
	await gotoHydrated(page, '/movements/new');
	await page.getByRole('button', { name: new RegExp(`^${legend}`) }).click();
	const dialog = page.getByRole('dialog').last();
	await expect(dialog).toBeVisible();
	return dialog.getByText(name, { exact: true }).count();
}

/** Archives (confirming) or unarchives the account or category whose detail is `url`. */
export async function setArchived(page: Page, url: string, archived: boolean) {
	await gotoHydrated(page, url);
	if (archived) {
		await page.getByRole('button', { name: es.lifecycle.archive }).click();
		await page.getByRole('alertdialog').getByRole('button', { name: es.lifecycle.archive }).click();
	} else {
		await page.getByRole('button', { name: es.lifecycle.unarchive }).click();
		await expect(
			page.getByRole('button', { name: es.lifecycle.archive, exact: true })
		).toBeVisible();
	}
}

/** The "Movimiento guardado." toast. */
export function toast(page: Page) {
	return page.locator('[data-sonner-toast]', { hasText: 'Movimiento guardado.' }).first();
}

/** The Guardar button of a page or drawer. */
export const save = (scope: Page | Locator) =>
	scope.getByRole('button', { name: 'Guardar', exact: true });

/** A fixed-payment row on /plan. */
export const rule = (page: Page, text: string) =>
	page.getByRole('listitem').filter({ hasText: text });

/** The Límites section of /plan. */
export const limitsRegion = (page: Page) =>
	page.getByRole('region', { name: es.plan.limits.title });

/** Picks the Ahorro drawer's unit (Monto / % del ingreso) and types the value; the caller saves. */
export async function fillSavingsDrawer(
	page: Page,
	o: { unit: 'amount' | 'percent'; value: string }
) {
	const radio = page.getByRole('radio', { name: es.plan.savings[o.unit], exact: true });
	await radio.click();
	await expect(radio).toBeChecked();
	await page.locator('input[name="savingsValue"]').fill(o.value);
}

/** The `day` of the month `back` months ago, as YYYY-MM-DD (1 = this month, 2 = last month). */
export function monthDay(back: number, day = 15) {
	const [y, m] = todayInAppTz().split('-').map(Number);
	return new Date(Date.UTC(y, m - back, day)).toISOString().slice(0, 10);
}

/** The start of a YYYY-MM-DD day in the app time zone, as the app stores a movement's `occurred_at`. */
export const dayStart = (ymd: string) => new Date(`${ymd}T00:00:00${appOffset()}`);

/** Waits for a background sync (MP, Gmail) to settle: `toPass`/`expect.poll` options; locator assertions take `.timeout`. */
export const SYNC_WAIT = { timeout: 40_000, intervals: [300, 500, 1000] };

/** The `"user".id` of `email`, as a subquery to embed in another query on the same `sql`. */
export const userIdOf = (sql: postgres.Sql, email: string) =>
	sql`(select id from "user" where email = ${email})`;

/** Runs `fn` with a connection to the e2e database. */
export async function withDb<T>(fn: (sql: postgres.Sql) => Promise<T>) {
	// Required by playwright.config.ts, which fails without it.
	const sql = postgres(process.env.DATABASE_URL!);
	try {
		return await fn(sql);
	} finally {
		await sql.end();
	}
}

/** The `"user".id` of `email`. */
export const userId = (email: string) =>
	withDb(async (sql) => (await sql`select id from "user" where email = ${email}`)[0].id as string);

type Row = Record<string, string | number | boolean | Date | null>;

/**
 * Inserts fixture rows (DB columns, money in minor units, every row with the same keys) straight into the DB,
 * for data a spec reads but does not test the creation of; returns their ids in order.
 */
export const insert = (table: string, rows: Row[]) =>
	withDb(async (sql) =>
		(await sql`insert into ${sql(table)} ${sql(rows)} returning *`).map((r) => r.id as string)
	);

/** Owner and label columns of the user tables specs look rows up in or clean up. */
const COLUMNS = {
	movements: ['user_id', 'description'],
	recurring_movements: ['user_id', 'description'],
	categories: ['user_id', 'name'],
	financial_accounts: ['owner_id', 'name']
} as const;
type Table = keyof typeof COLUMNS;

/** The id of (one of) `email`'s rows of `table` named (described) `name`. */
export const idByName = (table: Table, email: string, name: string) =>
	withDb(async (sql) => {
		const [owner, label] = COLUMNS[table].map((c) => sql(c));
		const [row] = await sql`select id from ${sql(table)}
			where ${owner} = ${userIdOf(sql, email)} and ${label} = ${name} order by id limit 1`;
		return row.id as string;
	});

/**
 * Cleanup: deletes `email`'s rows of `table` whose name (or description) contains `text`, any case. Delete
 * movements first: accounts and categories with movements cannot go; their rules and limits go with them.
 */
export const deleteRows = (table: Table, email: string, text: string) =>
	withDb((sql) => {
		const [owner, label] = COLUMNS[table].map((c) => sql(c));
		return sql`delete from ${sql(table)} where ${owner} = ${userIdOf(sql, email)}
			and ${label} ilike ${`%${text}%`}`;
	});

/** Uploads a Banco Galicia statement from /profile/galicia. */
export async function upload(page: Page, pdf: Buffer) {
	await page.goto('/profile/galicia');
	await page
		.locator('input[name="statement"]')
		.setInputFiles({ name: 'resumen.pdf', mimeType: 'application/pdf', buffer: pdf });
	await page.getByRole('button', { name: 'Subir resumen' }).click();
}

type FakeAlert = {
	merchant: string;
	amount: string;
	currency?: 'ARS' | 'USD';
	last4?: string;
	type?: string;
	foreign?: boolean;
	dkim?: 'pass' | 'fail';
	/** ISO date the alert is dated at (default: now). */
	date?: string;
	/** List the alert at `date` (as Gmail's `after:` does) instead of at its arrival. */
	listedAtDate?: boolean;
	/** A Banco Galicia Mastercard alert (in pesos; `amount` in es-AR form, "1.234,56"), with its cuotas. */
	mastercard?: { cuotas: string };
};

/** Puts a synthetic Visa (or Galicia Mastercard) alert in the fake Gmail mailbox. */
export async function fakeAlert(mailbox: string, o: FakeAlert) {
	const q = new URLSearchParams({
		email: mailbox,
		last4: o.last4 ?? '5678',
		merchant: o.merchant,
		amount: o.amount,
		currency: o.mastercard ? 'PESOS' : (o.currency ?? 'ARS'),
		// The words each bank's mail sends (not STORED_TYPE: a mail's input must not follow the app's constant).
		type: o.type ?? (o.mastercard ? 'COMPRA' : 'Compra'),
		foreign: o.foreign ? '1' : '0',
		dkim: o.dkim ?? 'pass'
	});
	if (o.date) q.set('date', o.date);
	if (o.listedAtDate) q.set('listed', 'date');
	if (o.mastercard) {
		q.set('network', 'mastercard');
		q.set('cuotas', o.mastercard.cuotas);
	}
	expect((await fetch(`${FAKE_GMAIL.url}/__fake/alert?${q}`)).ok).toBe(true);
}

/** Runs the sync through the "Sincronizar" action of /imports (the Gmail part runs before it answers). */
export async function gmailSync(page: Page) {
	expect((await post(page, '/imports?/sync')).ok()).toBe(true);
}

/** Links Gmail as `mailbox`: starts the link without following the redirect, so the consent can be asked for that login_hint. */
export async function linkGmail(page: Page, mailbox: string) {
	const start = await page.request.post('/profile/gmail?/connect', {
		form: {},
		headers: { origin: BASE_URL, accept: 'text/html' },
		maxRedirects: 0
	});
	const authorize = new URL(start.headers()['location']);
	authorize.searchParams.set('login_hint', mailbox);
	await page.goto(authorize.toString());
	await expect(page).toHaveURL(/\/profile\/gmail\?linked=1$/);
}

/** The review drawer of an imported item. */
export const reviewDrawer = (page: Page) =>
	page.getByRole('dialog', { name: 'Revisar movimiento' });

/** Opens the review drawer of the pending /imports item whose list row contains all `texts`. */
export async function openItem(page: Page, ...texts: string[]) {
	await gotoHydrated(page, '/imports');
	let row = page.locator('[role="list"] > [role="listitem"]');
	for (const t of texts) row = row.filter({ hasText: t });
	await row.getByRole('link').first().click();
	await expect(reviewDrawer(page)).toBeVisible();
	await expect(page).toHaveURL(/\/imports$/);
}
