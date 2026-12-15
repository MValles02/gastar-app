// One home for what the e2e config, the fakes (plain Node) and the specs share: the app URL, the seeded login and
// where each seeded user's signed-in state is saved, each fake's port (set E2E_PORT and the FAKE_*_PORT env vars
// to unique values per worktree), OAuth client and token key, and the fixture date helpers.
import { existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { APP_TZ, DAY_MS } from '../src/lib/shared/runtime.js';
import { DEFAULT_SEED_EMAIL, DEFAULT_SEED_PASSWORD } from '../scripts/lib/seed-identities.js';

// Local runs read DATABASE_URL, SEED_PASSWORD and any E2E_PORT/FAKE_*_PORT from .env, like the app and the db
// scripts; variables already set win. CI sets them in the environment.
if (existsSync('.env')) process.loadEnvFile('.env');

// One instant anchors every fixture-relative date of the run. The config imports this first, so the fakes and
// the workers inherit it; a run that crosses midnight in the app time zone then keeps fixtures on one day.
process.env.E2E_NOW ??= String(Date.now());
const NOW = Number(process.env.E2E_NOW);

export const BASE_URL = `http://localhost:${Number(process.env.E2E_PORT) || 5173}`;

// Same defaults as scripts/seed.js (local demo users, not secrets); every seeded user has this password.
export const SEED_EMAIL = process.env.SEED_EMAIL || DEFAULT_SEED_EMAIL;
export const SEED_PASSWORD = process.env.SEED_PASSWORD || DEFAULT_SEED_PASSWORD;

/**
 * Where the `setup` project (e2e/auth.setup.ts) saves a seeded user's signed-in state (gitignored).
 * @param {string} email
 */
export const authFile = (email) => `playwright/.auth/${email}.json`;

/** @param {number} port @param {string} clientId @param {string} clientSecret */
const fake = (port, clientId, clientSecret) => ({
	port,
	url: `http://127.0.0.1:${port}`,
	clientId,
	clientSecret
});
/** Base64 of 32 ASCII chars: a token encryption key (MP_TOKEN_KEY, GMAIL_TOKEN_KEY). */
/** @param {string} chars */
const tokenKey = (chars) => Buffer.from(chars).toString('base64');

/** e2e/fake-mp.js */
export const FAKE_MP = {
	...fake(Number(process.env.FAKE_MP_PORT) || 5199, 'test-client-id', 'test-client-secret'),
	tokenKey: tokenKey('0123456789abcdef0123456789abcdef')
};
/** e2e/fake-google.js */
export const FAKE_GOOGLE = fake(
	Number(process.env.FAKE_GOOGLE_PORT) || 5198,
	'test-google-client-id',
	'test-google-client-secret'
);
/** e2e/fake-gmail.js */
export const FAKE_GMAIL = {
	...fake(
		Number(process.env.FAKE_GMAIL_PORT) || 5197,
		'test-gmail-client-id',
		'test-gmail-client-secret'
	),
	tokenKey: tokenKey('fedcba9876543210fedcba9876543210')
};

export { DAY_MS };

/**
 * The app time zone's calendar day of an instant, as YYYY-MM-DD.
 * @param {number | Date} at
 */
export const appDay = (at) => new Intl.DateTimeFormat('en-CA', { timeZone: APP_TZ }).format(at);

/** The app time zone's UTC offset now, as "-03:00". */
export const appOffset = () =>
	new Intl.DateTimeFormat('en-US', { timeZone: APP_TZ, timeZoneName: 'longOffset' })
		.formatToParts(NOW)
		.find((p) => p.type === 'timeZoneName')
		?.value.replace('GMT', '') ?? '';

/**
 * The app time zone's calendar day `n` days ago, as YYYY-MM-DD.
 * @param {number} n
 */
export const arDaysAgo = (n) => appDay(NOW - n * DAY_MS);

// HTTP helpers of the fakes (e2e/fake-*.js).

/** @param {string | Buffer} buf */
export const b64url = (buf) => Buffer.from(buf).toString('base64url');

/**
 * @param {import('node:http').ServerResponse} res
 * @param {number} status
 * @param {unknown} body a string is sent as is, anything else as JSON
 */
export const send = (res, status, body, type = 'application/json') => {
	res.writeHead(status, { 'content-type': type });
	res.end(typeof body === 'string' ? body : JSON.stringify(body));
};

/** @param {import('node:http').ServerResponse} res @param {string} location */
export const redirect = (res, location) => {
	res.writeHead(302, { location });
	res.end();
};

/** @param {import('node:http').IncomingMessage} req @returns {Promise<string>} */
export const readBody = (req) =>
	new Promise((resolve) => {
		let data = '';
		req.on('data', (c) => (data += c));
		req.on('end', () => resolve(data));
	});

/**
 * Serves a fake on 127.0.0.1:`port`: /__fake/health answers ok (the config waits on it), every other
 * request goes to `handle`.
 * @param {number} port
 * @param {(req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse, url: URL) => unknown} handle
 */
export function serveFake(port, handle) {
	createServer((req, res) => {
		const url = new URL(req.url ?? '/', `http://127.0.0.1:${port}`);
		if (url.pathname === '/__fake/health') return send(res, 200, { ok: true });
		return handle(req, res, url);
	}).listen(port, '127.0.0.1');
}
