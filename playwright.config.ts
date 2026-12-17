import { defineConfig, devices } from '@playwright/test';
// Also loads .env (local runs), before anything here reads process.env.
import { authFile, BASE_URL, FAKE_GMAIL, FAKE_GOOGLE, FAKE_MP, SEED_EMAIL } from './e2e/fakes.js';

if (!process.env.DATABASE_URL)
	throw new Error(
		'DATABASE_URL is not set: e2e needs the migrated + seeded database (set it or add it to .env)'
	);

export default defineConfig({
	testDir: 'e2e',
	// Spec files run in parallel workers on one shared DB; tests inside a file run in order. Most
	// writers use the seeded `otro` user, so a spec that asserts exact figures uses data no other
	// file writes, or its own `newUser`.
	fullyParallel: false,
	// A forgotten test.only would silently shrink the CI run.
	forbidOnly: !!process.env.CI,
	// One per-test budget for the whole suite (Playwright's 30s default is too short for the multi-page
	// plan flows and MP syncs on CI runners); specs don't override it. Hooks get the same budget.
	timeout: 90_000,
	// Measured Dec 2026: 114 tests take ~2.3 min locally with 3 workers; mp-import.e2e.ts (serial, ~55 s) is the
	// longest file. CI runs 3 workers on ubuntu-latest.
	workers: process.env.CI ? 3 : undefined,
	// html feeds the report artifact CI uploads on failure.
	reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
	use: {
		baseURL: BASE_URL,
		// Lands in the html report CI uploads on failure.
		trace: 'retain-on-failure',
		// Chromium only: the runner's preinstalled Chrome. WebKit projects use Playwright's own build.
		launchOptions: process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}
	},
	projects: [
		// Signs every seeded user in once (https://playwright.dev/docs/auth). Specs start signed in as the
		// demo user; `test.use(signedInAs(email))` picks another seeded user, `test.use(SIGNED_OUT)` none.
		{ name: 'setup', testMatch: /auth\.setup\.ts/ },
		{
			name: 'chromium',
			testMatch: /.*\.e2e\.ts/,
			dependencies: ['setup'],
			use: { storageState: authFile(SEED_EMAIL) }
		},
		// Safari's engine on an iPhone viewport with touch: catches WebKit-only layout and JS bugs.
		// Locally it runs after `chromium`, not beside it: both projects run the same specs on one DB, and
		// specs with fixed names (e.g. card-matching's merchants) would see each other's rows. CI runs each
		// project on its own DB (E2E_PROJECT).
		{
			name: 'mobile-safari',
			testMatch: /.*\.e2e\.ts/,
			dependencies: process.env.E2E_PROJECT ? ['setup'] : ['setup', 'chromium'],
			use: { ...devices['iPhone 15'], launchOptions: {}, storageState: authFile(SEED_EMAIL) }
		}
	],
	webServer: [
		{
			command: 'node e2e/fake-mp.js',
			url: `${FAKE_MP.url}/__fake/health`,
			reuseExistingServer: !process.env.CI
		},
		{
			command: 'node e2e/fake-google.js',
			url: `${FAKE_GOOGLE.url}/__fake/health`,
			reuseExistingServer: !process.env.CI
		},
		{
			command: 'node e2e/fake-gmail.js',
			url: `${FAKE_GMAIL.url}/__fake/health`,
			reuseExistingServer: !process.env.CI
		},
		// Locally reuses an already running `pnpm dev` (and its .env); a reused server must have the same MP, Google and Gmail env.
		// Without one (CI), builds with VITE_E2E=1 (enables the test-only routes) and serves `node build`.
		// Set E2E_PORT, FAKE_MP_PORT, FAKE_GOOGLE_PORT and FAKE_GMAIL_PORT to unique values per worktree so a run never reuses another checkout's servers.
		{
			command: `pnpm build && node --env-file-if-exists=.env build`,
			url: `${BASE_URL}/health`,
			reuseExistingServer: !process.env.CI,
			// Default SIGKILL leaves child processes (vite, node build) running and the run never exits.
			gracefulShutdown: { signal: 'SIGTERM', timeout: 5000 },
			timeout: 180_000,
			env: {
				VITE_E2E: '1',
				// The specs sign up their own users.
				SIGNUP_OPEN: '1',
				PORT: new URL(BASE_URL).port,
				// Override .env (:5173) so a non-default E2E_PORT passes the CSRF origin check.
				ORIGIN: BASE_URL,
				BETTER_AUTH_URL: BASE_URL,
				MP_CLIENT_ID: FAKE_MP.clientId,
				MP_CLIENT_SECRET: FAKE_MP.clientSecret,
				MP_TOKEN_KEY: FAKE_MP.tokenKey,
				MP_AUTH_BASE_URL: FAKE_MP.url,
				MP_API_BASE_URL: FAKE_MP.url,
				MP_REPORT_POLL_MS: '100',
				MP_REPORT_TIMEOUT_MS: '5000',
				// Schedulers off (MP and Gmail) so e2e stays deterministic: syncs run only from the UI.
				MP_SYNC_INTERVAL_HOURS: '0',
				GOOGLE_CLIENT_ID: FAKE_GOOGLE.clientId,
				GOOGLE_CLIENT_SECRET: FAKE_GOOGLE.clientSecret,
				GOOGLE_DISCOVERY_URL: `${FAKE_GOOGLE.url}/.well-known/openid-configuration`,
				GMAIL_CLIENT_ID: FAKE_GMAIL.clientId,
				GMAIL_CLIENT_SECRET: FAKE_GMAIL.clientSecret,
				GMAIL_TOKEN_KEY: FAKE_GMAIL.tokenKey,
				GMAIL_AUTH_BASE_URL: FAKE_GMAIL.url,
				GMAIL_API_BASE_URL: FAKE_GMAIL.url,
				GMAIL_SYNC_INTERVAL_MINUTES: '0'
			}
		}
	]
});
