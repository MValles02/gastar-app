# Deployment

Gastar-specific deployment details. The shared pipeline, CI gate and script contract are in [WORKFLOW.md](WORKFLOW.md).

## Environments

| Environment   | Branch    | GitHub environment | URL                    | Image tag                              |
| ------------- | --------- | ------------------ | ---------------------- | -------------------------------------- |
| `development` | `develop` | `development`      | https://dev.gastar.app | `ghcr.io/mvalles02/gastar-app:develop` |
| `production`  | `main`    | `production`       | https://web.gastar.app | `ghcr.io/mvalles02/gastar-app:latest`  |

Every push to `develop` auto-deploys dev; every merge to `main` auto-deploys production (both skipped for doc-only changes). A PR merged by `auto-merge.yml` starts no push workflow, so it dispatches `deploy.yml` on the base branch instead, which builds and deploys without repeating CI ([WORKFLOW.md](WORKFLOW.md#auto-merge)). Environment branch policies limit `production` to `main` and `development` to `develop`. Dependabot PRs target `develop`.

Each image is also tagged `sha-<short sha>` (the first 7 characters of the commit, `type=sha` in `.github/workflows/deploy.yml`).

## Secrets and variables

Each GitHub environment (`production`, `development`) holds its own secrets:

- `DOKPLOY_WEBHOOK_URL`: the app's deploy webhook URL (Dokploy, app, Deployments, Webhook URL). It can only redeploy this app and can be regenerated there if it leaks. The app must have Auto Deploy enabled for the webhook to be accepted.
- `CF_ACCESS_CLIENT_ID` / `CF_ACCESS_CLIENT_SECRET`: a Cloudflare Access service token (`gastar-app-deploy`) sent as `CF-Access-Client-Id` / `CF-Access-Client-Secret` headers, since the Dokploy deploy API is protected by Cloudflare Access. The deploy step fails if any of these three secrets is missing.

Required GitHub variables:

- `HEALTH_URL` (main) / `DEV_HEALTH_URL` (develop): the health check URL the `deploy` job polls after triggering the webhook, waiting for it to report the new commit SHA before smoke-testing the home page. `DEV_HEALTH_URL` is `https://dev.gastar.app/health`. The job fails if the one for its branch is not set.

Optional GitHub variables: `BUILD_ARGS` (main) / `DEV_BUILD_ARGS` (develop), multi-line `KEY=VALUE` image build args; `GIT_SHA` is always passed.

Repository-level secrets `RESEND_API_KEY` and `ALERT_TO` and the repository variable `ALERT_FROM` are only for `alert.yml`, which emails failed `CI`, `Deploy` and `Auto-merge` runs ([WORKFLOW.md](WORKFLOW.md#alerts)); until they exist the alert job fails instead of sending.

`GITHUB_TOKEN` is provided automatically and used to push to GHCR.

## Runtime environment

The image is built with `docker build -t gastar-app .` and listens on `PORT` (default `3000`). Every variable the server reads is declared in `src/env.ts`, whose per-variable rules (for example `BETTER_AUTH_SECRET` of at least 32 characters, `ADDRESS_HEADER` = `CF-Connecting-IP`, token keys of 32 bytes) fail start in every environment. In production the app also refuses to start when a required variable is missing or a group below is only partly set (`src/lib/server/env-check.ts`). The image sets `BODY_SIZE_LIMIT=6M` so a 5 MB statement PDF fits in an upload.

| Variable                      | Notes                                                                                                                                                                                                                                                                       |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`                | Postgres connection string                                                                                                                                                                                                                                                  |
| `BETTER_AUTH_SECRET`          | Strong secret of at least 32 characters, e.g. `openssl rand -base64 32`                                                                                                                                                                                                                               |
| `BETTER_AUTH_URL`             | Public https URL of the app; email links are built from it                                                                                                                                                                                                                  |
| `ORIGIN`                      | Same public https URL (adapter-node CSRF check)                                                                                                                                                                                                                             |
| `ADDRESS_HEADER`              | `CF-Connecting-IP`. Required in production                                                                                                                                                                                                                                  |
| `RESEND_API_KEY`              | Resend API key restricted to the sending domain. Required in production                                                                                                                                                                                                    |
| `EMAIL_FROM`                  | Bare sender address on a domain verified in Resend, e.g. `no-reply@yourdomain`. Required in production                                                                                                                                                                     |
| `GIT_SHA`                     | Set by the image build (`--build-arg GIT_SHA`); `/health` reports it and the deploy waits for it. `null` when unset |
| `PORT`                        | Port to listen on (default `3000`)                                                                                                                                                                                                                                          |
| `GOOGLE_CLIENT_ID`            | Optional. "Continuar con Google" is on only when both `GOOGLE_*` are set; setting just one fails start in production. The client must list `https://<host>/api/auth/callback/google` as a redirect URI                                                                     |
| `GOOGLE_CLIENT_SECRET`        | Optional. Google OAuth client secret                                                                                                                                                                                                                                        |
| `SIGNUP_OPEN`                 | Optional. `1` opens public sign-up (email and Google); unset, it is closed ([features.md](features.md#signing-in)). Production leaves it unset; `.env.example` and the E2E web server set it |
| `MP_CLIENT_ID`                | Optional. Mercado Pago application client id. The Mercado Pago link is on only when `MP_CLIENT_ID`, `MP_CLIENT_SECRET` and `MP_TOKEN_KEY` are all set. The application must list `<ORIGIN>/profile/mercado-pago/callback` as a redirect URL                              |
| `MP_CLIENT_SECRET`            | Optional. Mercado Pago application client secret                                                                                                                                                                                                                            |
| `MP_TOKEN_KEY`                | Optional. Base64 of 32 bytes that encrypts users' Mercado Pago tokens: `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`. Another length fails start. Losing or changing it forces every user to link again                    |
| `MP_SYNC_INTERVAL_HOURS`      | Optional. Whole hours between automatic payment syncs (default `1`, `0` = off). The release report is requested once a day at 08:00 Buenos Aires and checked by every sync until it is ready                                                                                                                                   |
| `GMAIL_CLIENT_ID`             | Optional. Client of a separate Google Cloud project for the Gmail link (never the sign-in client). On only when `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET` and `GMAIL_TOKEN_KEY` are all set; setting only some fails start in production. Needs `https://<host>/profile/gmail/callback` as a redirect URI and the `gmail.readonly` scope |
| `GMAIL_CLIENT_SECRET`         | Optional. Gmail OAuth client secret                                                                                                                                                                                                                                         |
| `GMAIL_TOKEN_KEY`             | Optional. Like `MP_TOKEN_KEY`, for Gmail tokens                                                                                                                                                                                                                             |
| `GMAIL_SYNC_INTERVAL_MINUTES` | Optional. Minutes between automatic Gmail card-alert syncs (default `15`, `0` = off)                                                                                                                                                                                       |
| `PROD_READONLY_DATABASE_URL`  | Dev app only. Read-only connection to the production DB, see [Dev data sync](#dev-data-sync)                                                                                                                                                                               |
| `DEV_SYNC_EMAIL`              | Dev app only. Email of the prod user whose data is copied to dev                                                                                                                                                                                                            |
| `DEV_SYNC_TARGET_EMAIL`       | Dev app only, optional. Email of the dev user that receives the copy (default `DEV_SYNC_EMAIL`)                                                                                                                                                                             |

Tests only (they point the integrations at the local fakes): `GOOGLE_DISCOVERY_URL`, `MP_AUTH_BASE_URL`, `MP_API_BASE_URL`, `MP_REPORT_POLL_MS`, `MP_REPORT_TIMEOUT_MS`, `GMAIL_AUTH_BASE_URL`, `GMAIL_API_BASE_URL`.

Notes:

- `CF-Connecting-IP` is trustworthy only because the origin accepts Cloudflare IPs only (firewall ipset); if the origin is ever exposed directly, the header is spoofable.
- The Content-Security-Policy is enforced (`kit.csp` in `vite.config.ts`); violations are posted to `/csp-report` and logged as `csp-violation` lines.
- Rate limits are kept in Postgres (`rate_limit` table), so they survive deploys and are shared while the old and new containers both run: Better Auth's on its HTTP endpoints (`/api/auth/*`, rows keyed by IP + path) and the app's own on form actions and integration links (`src/lib/server/rate-limit.ts`, rows keyed `app:<bucket>:<IP or user id>`). Stale rows are deleted now and then as hits are recorded.
- Migrations run at container start (`Dockerfile`, `scripts/migrate.js`) and must be backward-compatible with the previous release (`docs/WORKFLOW.md`).

### Email (Resend)

Sign-up verification (when sign-up is open) and password reset links are sent through Resend:

1. Verify the sending domain in Resend and add its DNS records (SPF/MX, DKIM, optional DMARC).
2. Create an API key restricted to that domain and set `RESEND_API_KEY` and `EMAIL_FROM`.

### Creating users

With sign-up closed, users are created by hand. To create a pre-verified user from inside the running container (e.g. the Dokploy container terminal):

```sh
node scripts/create-user.js <email> "<name>"
```

`create-user.js` asks for the password, so run it in a terminal: over SSH, `ssh -t <host> 'docker exec -it <container> node scripts/create-user.js …'` (without `-t`, `docker exec -it` fails with "stdin is not a terminal").

Why it is closed: from 2026-11-06 a bot signed up with the name "Test" and third-party emails, a few per hour from many IPs, so the per-IP rate limit never fired; each sign-up sent a verification email to someone who never asked for it. Its 826 accounts (none with financial data) were deleted on 2026-12-11 and sign-up was closed in the app.

A Cloudflare WAF custom rule on the `gastar.app` zone, "Bloquear altas (signup cerrado)" (action Block), also stops sign-up attempts at the edge, on both web and dev:

```
(http.host in {"web.gastar.app" "dev.gastar.app"} and http.request.method eq "POST" and (http.request.uri.path eq "/signup" or starts_with(http.request.uri.path, "/api/auth/sign-up")))
```

To reopen sign-up, delete or disable that rule (Security → Security rules) as well as setting `SIGNUP_OPEN=1`, and add a captcha (Turnstile) to the form first. Don't turn on Bot Fight Mode for this: on the Free plan it can't exempt paths and it challenges the deploy's `/health` and webhook calls.

## Public repository

This repository is public on purpose and stays public. That means:

- Never commit secrets, `.env*` files (except `.env.example`), real user data, or VPS IPs, hostnames and internal URLs that are not already public. Secrets live only in GitHub Actions secrets and Dokploy.
- PRs from forks run CI without secrets; deploys run only on pushes to `develop` and `main`.
- Workflows never run PR code with secrets: `auto-merge.yml` runs on `pull_request` for same-repo PRs only and has no checkout step.
- Report vulnerabilities privately (a GitHub security advisory), never as a public issue with exploit detail.

## Dokploy

Production app:

- Image: `ghcr.io/mvalles02/gastar-app:latest`, pulled with registry credentials for private GHCR.
- Health check path: `/health`.
- Rollbacks enabled.

Development is a separate Dokploy app:

- Image: `ghcr.io/mvalles02/gastar-app:develop`.
- Its own Postgres database, never the production DB.
- Domain `dev.gastar.app`; `BETTER_AUTH_URL` and `ORIGIN` are `https://dev.gastar.app`.
- Its own `BETTER_AUTH_SECRET`; other env vars as in [Runtime environment](#runtime-environment).

Backups: Dokploy's Postgres backups must be enabled for production. Restoring from a backup is a manual, deliberate operation, not part of the automated rollback path.

## Dev data sync

A daily job copies one production user's financial data over a user on dev. Only financial data moves (accounts, categories, recurring movements, movements, plans and limits, import rules/items, card statements/cards/alerts, the "Importar desde" setting in `import_settings`), never auth data (`user`, `session`, `account`, `verification`) or connection tokens (`mp_connections`, `gmail_connections`, `galicia_connections`, `mp_sync_state`).

`scripts/sync-dev-user.js` (`pnpm db:sync-dev-user`) reads one consistent read-only snapshot from prod, then in a single dev transaction deletes the dev user's data, inserts the prod data (same UUIDs, scoped to the dev user id), restores dev's Mercado Pago and Galicia account links and verifies counts and foreign keys. Any failure rolls back and exits 1. It refuses to run if both URLs point at the same database or server, if the target email ends in `@gastar.local`, or if a sync that started less than 15 minutes ago is still running. Logs never contain error messages, row values, URLs or emails.

One-time role on the prod DB, run as the `gastar` superuser:

```sql
CREATE ROLE gastar_dev_sync LOGIN PASSWORD '<generated>';
GRANT CONNECT ON DATABASE gastar TO gastar_dev_sync;
GRANT USAGE ON SCHEMA public TO gastar_dev_sync;
GRANT SELECT ON financial_accounts, categories, recurring_movements, movements, spending_plans,
  plan_category_limits, import_rules, import_items, card_statements, import_cards, card_alerts,
  import_settings
  TO gastar_dev_sync;
GRANT SELECT (id, email) ON "user" TO gastar_dev_sync;
ALTER ROLE gastar_dev_sync SET default_transaction_read_only = on;
```

A new table that should be copied needs its own `GRANT SELECT`, an entry in `USER_TABLES` (`src/lib/shared/user-data.js`) and its foreign keys in the script's `FKS` list.

A copied table that does not exist on prod yet (develop is ahead of main) is skipped: dev's rows in it are kept (logged as `prod=absent`), and their links to copied accounts or import items are restored when the targets still exist. When a migration adds a copied table to prod, run `GRANT SELECT ON <table> TO gastar_dev_sync;` on prod. Until then the job fails with `schema <table> no grant`.

A column prod still has but dev already dropped (a contract migration in develop, not yet promoted) is not copied, and the job logs `<table>.<column> skipped`. A column dev has but prod lacks is left to its default, and the job fails with `dev column required` when it is NOT NULL without a default.

Env vars on the dev app only:

- `PROD_READONLY_DATABASE_URL` (secret): `postgres://gastar_dev_sync:<password>@<prod db host>:5432/gastar`, where the host is the production database service's internal name on the Dokploy network.
- `DEV_SYNC_EMAIL`: the prod user's email.
- `DEV_SYNC_TARGET_EMAIL` (optional): the dev user's email, if it differs.

Schedule: a Dokploy Schedule on the dev app, command `node scripts/sync-dev-user.js`, cron `30 9 * * *` (UTC, 06:30 ART).

The first run clears dev's Mercado Pago and Galicia account picks once (the account ids change to the prod ones); pick them again on dev. Later runs keep them.

Manual run: `docker exec <dev web container> node scripts/sync-dev-user.js`.

## Dev test user

`scripts/seed-test-user.js` (`pnpm db:seed-test-user [email]`, default `prueba@gastar.local`) gives a synthetic dev user a deterministic year of data relative to today (12 full months plus the current one, ARS and USD, with the edge cases listed in the script's header). It has no import data or connections.

It refuses any email not ending in `@gastar.local` and needs the user to exist; each run replaces only that user's financial data (auth rows and connections stay). Create the user once (it asks for the password), then seed it, from the dev container:

```sh
docker exec -it <dev web container> node scripts/create-user.js prueba@gastar.local "Prueba"
docker exec <dev web container> node scripts/seed-test-user.js
```

Re-run the seed to reset the test user to the same year shifted to the current date.

## Rollback

1. In Dokploy, roll back the application to the previous image tag (`sha-<short sha>`).
2. Because migrations are backward-compatible, the old image keeps working against the current schema, so no database rollback is needed.
3. Only restore a database backup if data itself was corrupted, and treat that as a separate, deliberate operation.

## Promotion checks

Before promoting `develop` to `main`, verify on https://dev.gastar.app:

- Login and password reset; sign-up with email verification only if dev has `SIGNUP_OPEN=1` (closed sign-up shows the "no estamos abriendo cuentas" notice).
- Accounts: create and edit an account; balances are correct.
- Movements: create income, expense and transfer; category net and the monthly view update.
- Mercado Pago import, if the change touches it.
- Google sign-in, if the change touches it: sign in and sign up with Google.
- `/health` reports the deployed commit SHA.

## Local development

Setup commands are in the [README quick start](../README.md#quick-start). Docker Desktop on Windows needs the WSL2 backend; a native Postgres 17 also works if `DATABASE_URL` points at a localhost database with role and database `gastar`. `pnpm test:e2e` also needs `pnpm exec playwright install chromium webkit`: it runs the specs on Chromium and then on `mobile-safari` (WebKit, iPhone 15).

- **Seed** (`scripts/seed.js`): requires `SEED_PASSWORD` and a localhost `DATABASE_URL`; safe to re-run (it resets only the seeded users). Demo login: `demo@gastar.local` (override with `SEED_EMAIL`) and your `SEED_PASSWORD`. It also creates the users the E2E specs log in as (`scripts/lib/seed-identities.js`). To give an existing `@gastar.local` user a year of data on any database, use `pnpm db:seed-test-user <email>`.
- **Email outbox**: without `RESEND_API_KEY`, emails are kept in memory and `GET /dev/outbox?to=<email>` returns the latest one (verification and reset links).
- **Dev endpoints**: everything under `/dev/` answers 404 unless the server runs in dev mode or an E2E build (`src/hooks.server.ts`). Besides the outbox, `POST /dev/mp-reset` wipes the signed-in user's import data and Mercado Pago link, and `POST /dev/gmail-refresh` refreshes their Gmail token.
- **E2E fakes**: `pnpm test:e2e` starts fake Mercado Pago, Google and Gmail servers (`e2e/fake-*.js`, ports in `e2e/fakes.js`) and points the app at them. It reuses a running `pnpm dev`, else builds with `VITE_E2E=1` (raises rate limits, enables `/dev/`) and serves `node build`. It needs the migrated and seeded DB; a `setup` project signs the seeded users in once and saves their sessions under `playwright/.auth/` (gitignored). The signup specs sign up their own users, so a reused `pnpm dev` needs `SIGNUP_OPEN=1` (set in `.env.example`). Set `E2E_PORT` and the `FAKE_*_PORT` variables per worktree to run several checkouts at once.
- **Dev data sync**: `pnpm db:sync-dev-user` runs the [Dev data sync](#dev-data-sync) locally (needs `PROD_READONLY_DATABASE_URL` and `DEV_SYNC_EMAIL`).
- **Create a user**: `pnpm user:create <email> "<name>"`.
- **Screenshots**: `pnpm screenshots` (`scripts/screenshots.js`) regenerates `docs/screenshots/`. It reseeds the database in `DATABASE_URL` with `pnpm db:seed`, adds its own fixtures to the demo user, starts its own dev server (port `SCREENSHOTS_PORT`, default 5180, with sign-up closed and Mercado Pago and Gmail switched on with dummy clients) and captures every screen at 390 px in [features.md](features.md) order, plus the README hero in light and dark. It needs Playwright's Chromium and changes the demo user's data, so re-run `pnpm db:seed` afterwards if needed. It is not part of CI.
