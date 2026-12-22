// Regenerates docs/screenshots/: every screen at phone width, numbered in docs/features.md order, plus the README hero
// shots in light and dark. Not a test and not part of CI: run it by hand after a visible change (`pnpm screenshots`).
//
// It reseeds the database in DATABASE_URL (`pnpm db:seed`, localhost only), adds a few fixtures of its own to the
// demo user (import items, a Banco Galicia link, a repeating payment for the plan wizard's suggestions), starts its
// own dev server with Mercado Pago and Gmail switched on (dummy clients, never contacted) and public sign-up closed,
// signs in as the demo user and captures. Every shot comes from that one data state. Needs a migrated database and
// Playwright's Chromium (`pnpm exec playwright install chromium`).
//
// Env: DATABASE_URL (from .env when unset), SEED_PASSWORD (default demo1234), SCREENSHOTS_PORT (default 5180).
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { chromium } from '@playwright/test';
import postgres from 'postgres';
import { DEFAULT_SEED_EMAIL, DEFAULT_SEED_PASSWORD } from './lib/seed-identities.js';

if (existsSync('.env')) process.loadEnvFile('.env');

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
	console.error('DATABASE_URL is not set (env or .env).');
	process.exit(1);
}
const EMAIL = DEFAULT_SEED_EMAIL;
const PASSWORD = process.env.SEED_PASSWORD || DEFAULT_SEED_PASSWORD;
const PORT = Number(process.env.SCREENSHOTS_PORT) || 5180;
const BASE_URL = `http://localhost:${PORT}`;
const OUT = 'docs/screenshots';
const PHONE = { width: 390, height: 844 };
/** Dummy OAuth settings: they only switch the Mercado Pago and Gmail screens on. */
const DUMMY_KEY = Buffer.from('screenshots-screenshots-01234567').toString('base64');
/** Every shot, in docs/features.md order: a file's number is its position here, whatever order they are taken in. */
const SHOTS = [
	'login',
	'signup',
	'forgot-password',
	'verify-email',
	'reset-password',
	'home',
	'movements',
	'movement-filters',
	'new-movement',
	'transfer',
	'accounts',
	'account-detail',
	'new-account',
	'categories',
	'category-detail',
	'new-category',
	'plan',
	'plan-recurring',
	'new-recurring',
	'plan-limit',
	'new-limit',
	'plan-savings',
	'plan-empty',
	'plan-setup-1',
	'plan-setup-2',
	'plan-setup-3',
	'plan-setup-4',
	'plan-setup-5',
	'reports',
	'notifications',
	'imports',
	'import-review',
	'vinculaciones',
	'mercado-pago',
	'gmail',
	'galicia',
	'profile',
	'profile-password',
	'profile-delete'
];

// 1. One data state: the demo seed plus this script's fixtures.
const seeded = spawnSync(process.execPath, ['scripts/seed.js'], {
	stdio: 'inherit',
	env: { ...process.env, SEED_PASSWORD: PASSWORD }
});
if (seeded.status !== 0) process.exit(seeded.status ?? 1);

const sql = postgres(DATABASE_URL, { max: 1 });
const ids = await fixtures();

// 2. A dev server of its own.
const server = spawn(
	process.execPath,
	[
		'node_modules/vite/bin/vite.js',
		'dev',
		'--host',
		'127.0.0.1',
		'--port',
		String(PORT),
		'--strictPort'
	],
	{
		stdio: ['ignore', 'ignore', 'inherit'],
		env: {
			...process.env,
			BETTER_AUTH_URL: BASE_URL,
			ORIGIN: BASE_URL,
			SIGNUP_OPEN: '0',
			GOOGLE_CLIENT_ID: '',
			GOOGLE_CLIENT_SECRET: '',
			MP_CLIENT_ID: 'screenshots',
			MP_CLIENT_SECRET: 'screenshots',
			MP_TOKEN_KEY: DUMMY_KEY,
			MP_SYNC_INTERVAL_HOURS: '0',
			GMAIL_CLIENT_ID: 'screenshots',
			GMAIL_CLIENT_SECRET: 'screenshots',
			GMAIL_TOKEN_KEY: DUMMY_KEY,
			GMAIL_SYNC_INTERVAL_MINUTES: '0'
		}
	}
);

let failed = false;
try {
	await waitForServer();
	await capture();
} catch (err) {
	failed = true;
	console.error(err);
} finally {
	server.kill();
	await sql.end();
}
process.exit(failed ? 1 : 0);

/** The demo user's ids the shots open, after adding the fixtures the seed lacks. */
async function fixtures() {
	const [user] = await sql`select id from "user" where email = ${EMAIL}`;
	const userId = user.id;
	const account = async (name) =>
		(await sql`select id from financial_accounts where owner_id = ${userId} and name = ${name}`)[0]
			.id;
	const category = async (name) =>
		(await sql`select id from categories where user_id = ${userId} and name = ${name}`)[0].id;
	const bank = await account('Banco Galicia');
	const mp = await account('Mercado Pago');
	const usd = await account('Ahorro USD');
	const superCat = await category('Supermercado');
	const bills = await category('Servicios');
	const out = await category('Salidas');

	const now = new Date();
	const daysAgo = (n, hour = 15) => {
		const d = new Date(now.getTime() - n * 86_400_000);
		d.setUTCHours(hour, 0, 0, 0);
		return d;
	};
	const monthsAgo = (n, day) =>
		new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - n, day, 15));

	await sql.begin(async (tx) => {
		// A payment repeated in each of the last three full months and no rule: the wizard's step 2 suggests it.
		for (const n of [1, 2, 3]) {
			await tx`
				insert into movements (id, user_id, type, occurred_at, description, amount, account_id, category_id)
				values (${randomUUID()}, ${userId}, 'outcome', ${monthsAgo(n, 9)}, 'Seguro del auto', ${68_500_00}, ${mp}, ${bills})
			`;
		}

		// Banco Galicia statements land on the bank account; its items wait in Pendientes.
		await tx`
			insert into galicia_connections (user_id, ars_account_id, usd_account_id)
			values (${userId}, ${bank}, ${usd})
		`;
		await tx`
			insert into import_rules (id, user_id, match_kind, match_value, type, category_id, description)
			values (${randomUUID()}, ${userId}, 'merchant', 'coto', 'outcome', ${superCat}, 'Coto')
		`;
		const item = (key, merchant, amount, when, extra = {}) => ({
			id: randomUUID(),
			user_id: userId,
			account_id: bank,
			external_key: `screenshots:${key}`,
			source: 'galicia_visa',
			kind: 'card_purchase',
			status: 'pending',
			occurred_at: when,
			amount,
			is_credit: false,
			raw_description: merchant,
			merchant,
			...extra
		});
		const items = [
			item('coto', 'COTO', 38_450_00, daysAgo(1)),
			item('shell', 'SHELL', 52_000_00, daysAgo(1)),
			item('farmacity', 'FARMACITY', 17_890_00, daysAgo(2)),
			item('steam', 'STEAM', 9_99, daysAgo(3), { account_id: usd })
		];
		// An item a rule approved by itself after the last upload: listed under "Aprobados solos".
		const movementId = randomUUID();
		await tx`
			insert into movements (id, user_id, type, occurred_at, description, amount, account_id, category_id)
			values (${movementId}, ${userId}, 'outcome', ${daysAgo(4)}, 'Coto', ${21_300_00}, ${bank}, ${superCat})
		`;
		items.push(
			item('coto-auto', 'COTO', 21_300_00, daysAgo(4), {
				status: 'approved',
				movement_id: movementId,
				auto_approved_at: daysAgo(1, 12)
			})
		);
		// The statement that purchase is on: closed, not due yet, so the account shows it as not debited.
		const day = (n) => daysAgo(n).toISOString().slice(0, 10);
		await tx`
			insert into card_statements (user_id, source, number_hash, closing, due_date)
			values (${userId}, 'galicia_visa', 'screenshots', ${day(3)}, ${day(-8)})
		`;
		const columns = Object.keys(items.at(-1));
		await tx`insert into import_items ${tx(
			items.map((i) => ({ movement_id: null, auto_approved_at: null, ...i })),
			columns
		)}`;
	});

	const [transfer] = await sql`
		select id from movements
		where user_id = ${userId} and type = 'transfer' and exchange_rate is not null
		order by occurred_at desc limit 1
	`;
	const [rule] = await sql`
		select id from recurring_movements
		where user_id = ${userId} and description = 'Alquiler'
	`;
	const [pending] = await sql`
		select id from import_items where user_id = ${userId} and external_key = 'screenshots:coto'
	`;
	return { userId, bank, superCat, out, transfer: transfer.id, rule: rule.id, item: pending.id };
}

async function waitForServer() {
	for (let i = 0; i < 120; i++) {
		try {
			if ((await fetch(`${BASE_URL}/health`)).ok) return;
		} catch {
			// not up yet
		}
		await new Promise((r) => setTimeout(r, 500));
	}
	throw new Error(`The dev server did not answer on ${BASE_URL}.`);
}

/** Waits for hydration and for every running animation (drawers sliding in, charts) to finish. */
async function settle(page) {
	await page.locator('html[data-hydrated]').waitFor({ state: 'attached' });
	await page.evaluate(() => document.fonts.ready);
	await page.waitForFunction(() =>
		document
			.getAnimations()
			.every((a) => a.playState !== 'running' || a.effect?.getTiming().iterations === Infinity)
	);
}

async function capture() {
	rmSync(OUT, { recursive: true, force: true });
	mkdirSync(`${OUT}/readme`, { recursive: true });
	const browser = await chromium.launch();
	const context = (colorScheme) =>
		browser.newContext({
			baseURL: BASE_URL,
			viewport: PHONE,
			deviceScaleFactor: 2,
			isMobile: true,
			hasTouch: true,
			colorScheme,
			reducedMotion: 'reduce',
			locale: 'es-AR',
			timezoneId: 'America/Argentina/Buenos_Aires'
		});

	/** Saves one of SHOTS; `full` captures the whole page instead of one phone screen. */
	const shot = async (page, name, { full = false } = {}) => {
		const n = SHOTS.indexOf(name) + 1;
		if (!n) throw new Error(`${name} is not in SHOTS.`);
		await settle(page);
		const file = `${OUT}/${String(n).padStart(2, '0')}-${name}.png`;
		// A whole page as one tall phone screen, so the floating tab bar stays at the bottom.
		if (full)
			await page.setViewportSize({
				...PHONE,
				height: await page.evaluate(() => document.documentElement.scrollHeight)
			});
		await page.screenshot({ path: file, animations: 'disabled', caret: 'hide' });
		if (full) await page.setViewportSize(PHONE);
		console.log(file);
	};
	/** A drawer route: the parent screen with the drawer on top. */
	const drawer = async (page, url) => {
		await open(page, url);
		await page.getByRole('dialog').last().waitFor();
	};

	// Signed out.
	const guest = await (await context('light')).newPage();
	await open(guest, '/login');
	await shot(guest, 'login');
	await open(guest, '/signup');
	await shot(guest, 'signup');
	await open(guest, '/forgot-password');
	await shot(guest, 'forgot-password');
	await open(guest, '/verify-email?error=TOKEN_EXPIRED');
	await shot(guest, 'verify-email');
	await open(guest, '/reset-password?token=screenshots');
	await shot(guest, 'reset-password');

	const light = await context('light');
	const page = await light.newPage();
	await signIn(page);

	// Inicio and Movimientos.
	await open(page, '/');
	await shot(page, 'home', { full: true });
	await open(page, '/movements');
	await shot(page, 'movements');
	await page.getByRole('button', { name: /^Filtros/ }).click();
	await page.getByRole('dialog').waitFor();
	await shot(page, 'movement-filters');
	await drawer(page, '/movements/new');
	await shot(page, 'new-movement');
	await drawer(page, `/movements/${ids.transfer}`);
	await shot(page, 'transfer');

	// Cuentas and Categorías.
	await open(page, '/accounts');
	await shot(page, 'accounts');
	await drawer(page, `/accounts/${ids.bank}`);
	await shot(page, 'account-detail');
	await drawer(page, '/accounts/new');
	await shot(page, 'new-account');
	await open(page, '/categories');
	await shot(page, 'categories');
	await drawer(page, `/categories/${ids.superCat}`);
	await shot(page, 'category-detail');
	await drawer(page, '/categories/new');
	await shot(page, 'new-category');

	// Plan.
	await open(page, '/plan');
	await shot(page, 'plan', { full: true });
	await drawer(page, `/plan/recurring/${ids.rule}`);
	await shot(page, 'plan-recurring');
	await drawer(page, '/plan/recurring/new?type=outcome');
	await shot(page, 'new-recurring');
	await drawer(page, `/plan/limits/${ids.out}`);
	await shot(page, 'plan-limit');
	await drawer(page, '/plan/limits/new');
	await shot(page, 'new-limit');
	await drawer(page, '/plan/savings');
	await shot(page, 'plan-savings');

	// Reportes, Avisos, Imports, Perfil.
	await open(page, '/reports');
	await shot(page, 'reports', { full: true });
	await open(page, '/notifications');
	await shot(page, 'notifications');
	await open(page, '/imports');
	await shot(page, 'imports');
	await drawer(page, `/imports/${ids.item}`);
	await shot(page, 'import-review');
	await open(page, '/profile/vinculaciones');
	await shot(page, 'vinculaciones');
	await open(page, '/profile/mercado-pago');
	await shot(page, 'mercado-pago');
	await open(page, '/profile/gmail');
	await shot(page, 'gmail');
	await open(page, '/profile/galicia');
	await shot(page, 'galicia');
	await open(page, '/profile');
	await shot(page, 'profile', { full: true });
	await drawer(page, '/profile/password');
	await shot(page, 'profile-password');
	await drawer(page, '/profile/delete');
	await shot(page, 'profile-delete');

	// README hero: one phone screen each, light and dark.
	const dark = await context('dark');
	const darkPage = await dark.newPage();
	await darkPage.context().addCookies(await light.cookies());
	for (const [p, theme] of [
		[page, 'light'],
		[darkPage, 'dark']
	]) {
		for (const [url, name] of [
			['/', 'inicio'],
			['/plan', 'plan'],
			['/reports', 'reportes']
		]) {
			await open(p, url);
			await settle(p);
			await p.screenshot({ path: `${OUT}/readme/${name}-${theme}.png`, animations: 'disabled' });
		}
	}

	// Last, since it deletes the plan: the empty Plan and the setup wizard, steps 1 to 3 with no plan
	// (step 3 is where the wizard creates it), 4 and 5 with a fresh plan and no limits yet.
	await sql`delete from plan_category_limits where plan_id in (select id from spending_plans where user_id = ${ids.userId})`;
	await sql`delete from spending_plans where user_id = ${ids.userId}`;
	await open(page, '/plan');
	await shot(page, 'plan-empty');
	for (const step of [1, 2, 3]) {
		await open(page, `/plan/setup?step=${step}`);
		await shot(page, `plan-setup-${step}`, { full: true });
	}
	await sql`
		insert into spending_plans (id, user_id, currency, savings, month)
		values (${randomUUID()}, ${ids.userId}, 'ARS', ${150_000_00}, null)
	`;
	for (const step of [4, 5]) {
		await open(page, `/plan/setup?step=${step}`);
		await shot(page, `plan-setup-${step}`, { full: true });
	}

	await browser.close();
}

async function signIn(page) {
	await open(page, '/login');
	await page.getByLabel('Email').fill(EMAIL);
	await page.getByLabel('Contraseña', { exact: true }).fill(PASSWORD);
	await page.getByRole('button', { name: 'Ingresar' }).click();
	await page.waitForURL(`${BASE_URL}/`);
}

/** @param {import('@playwright/test').Page} page */
async function open(page, url) {
	await page.goto(url);
	await settle(page);
}
