# Deployment

Gastar-specific deployment details. The shared pipeline, CI gate and script contract are in [WORKFLOW.md](WORKFLOW.md).

## Environments

| Environment   | Branch    | GitHub environment | URL                    | Image tag                           |
| ------------- | --------- | ------------------ | ---------------------- | ----------------------------------- |
| `development` | `develop` | `development`      | https://dev.gastar.app | `ghcr.io/mvalles02/gastar-app:develop` |
| `production`  | `main`    | `production`       | https://web.gastar.app | `ghcr.io/mvalles02/gastar-app:latest`  |

Every push to `develop` auto-deploys dev; every merge to `main` auto-deploys production (skipped for doc-only changes). Environment branch policies limit `production` to `main` and `development` to `develop`. Dependabot PRs target `develop`.

Each image is also tagged `sha-<full sha>`.

## Secrets and variables

Each GitHub environment (`production`, `development`) holds its own secrets:

- `DOKPLOY_WEBHOOK_URL`: the app's deploy webhook URL (Dokploy, app, Deployments, Webhook URL). It can only redeploy this app and can be regenerated there if it leaks. The app must have Auto Deploy enabled for the webhook to be accepted.
- `CF_ACCESS_CLIENT_ID` / `CF_ACCESS_CLIENT_SECRET`: a Cloudflare Access service token (`gastar-app-deploy`) sent as `CF-Access-Client-Id` / `CF-Access-Client-Secret` headers, since `dokploy.mateovalles.com/api/deploy*` is protected by Cloudflare Access. The deploy step fails if any of these three secrets is missing.

Required GitHub variables:

- `HEALTH_URL` (main) / `DEV_HEALTH_URL` (develop): the health check URL the `deploy` job polls after triggering the webhook, waiting for it to report the new commit SHA before smoke-testing the home page. `DEV_HEALTH_URL` is `https://dev.gastar.app/health`. The job fails if the one for its branch is not set.

`GITHUB_TOKEN` is provided automatically and used to push to GHCR. Runtime env vars: see the Production section of the [README](../README.md).

## Public repository

This repository is public on purpose and stays public. That means:

- Never commit secrets, `.env*` files (except `.env.example`), real user data, or VPS IPs, hostnames and internal URLs that are not already public. Secrets live only in GitHub Actions secrets and Dokploy.
- PRs from forks run CI without secrets; deploys run only on pushes to `develop` and `main`.
- A `pull_request_target` workflow never checks out or runs PR code (`auto-merge.yml` has no checkout step).
- Report vulnerabilities privately (a GitHub security advisory), never as a public issue with exploit detail.

## Dokploy

Production app:

- Image: `ghcr.io/mvalles02/gastar-app:latest`, pulled with registry credentials for private GHCR.
- Health check path: `/health`.
- Rollbacks enabled.

Development uses a separate Dokploy app, `gastarapp-web-b3u4nb`:

- Image: `ghcr.io/mvalles02/gastar-app:develop`.
- Its own Postgres database, never the production DB.
- Domain `dev.gastar.app`; `BETTER_AUTH_URL` and `ORIGIN` are `https://dev.gastar.app`.
- Its own `BETTER_AUTH_SECRET`; other env vars as in the README.

Migrations run automatically at container start (see `Dockerfile`, `scripts/migrate.js`).

Backups: enable Dokploy's Postgres backups before the first production deploy. Restoring from a backup is a manual, deliberate operation, not part of the automated rollback path.

## Dev data sync

A daily job copies the owner's production financial data over his user on dev, so import features can be tested on dev instead of prod. This is the one approved exception to "prod data never leaves prod": only that user's financial data moves (accounts, categories, recurring movements, movements, plans and limits, import rules/items, card statements/cards/alerts, the "Importar desde" setting in `import_settings`), never auth data (`user`, `session`, `account`, `verification`) or connection tokens (`mp_connections`, `gmail_connections`, `galicia_connections`, `mp_sync_state`).

`scripts/sync-dev-user.js` reads one consistent read-only snapshot from prod, then in a single dev transaction deletes the dev user's data, inserts the prod data (same UUIDs, scoped to the dev user id), restores dev's Mercado Pago and Galicia account links and verifies counts and foreign keys. Any failure rolls back and exits 1. It refuses to run if both URLs point at the same database or server, if the target email ends in `@gastar.local`, or if a sync that started less than 15 minutes ago is still running. Logs never contain error messages, row values, URLs or emails.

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

A NEW table that should be copied later needs its own `GRANT SELECT` plus an update of the table list in the script.

A copied table that does not exist on prod yet (develop is ahead of main) is skipped: dev's rows in it are kept (logged as `prod=absent`), and their links to copied accounts or import items are restored when the targets still exist. When a migration adds a copied table to prod, run `GRANT SELECT ON <table> TO gastar_dev_sync;` on prod. Until then the job fails with `schema <table> no grant`, by design.

A column prod still has but dev already dropped (a contract migration in develop, not yet promoted) is not copied, and the job logs `<table>.<column> skipped`. A column dev has but prod lacks is left to its default, and the job fails with `dev column required` when it is NOT NULL without a default.

Env vars on the dev app only:

- `PROD_READONLY_DATABASE_URL` (secret): `postgres://gastar_dev_sync:<password>@gastarapp-database-hmi1zv:5432/gastar`.
- `DEV_SYNC_EMAIL`: the prod user's email.
- `DEV_SYNC_TARGET_EMAIL` (optional): the dev user's email, if it differs.

Schedule: a Dokploy Schedule on the dev app (`gastarapp-web-b3u4nb`), command `node scripts/sync-dev-user.js`, cron `30 9 * * *` (UTC, 06:30 ART).

The first run clears dev's Mercado Pago and Galicia account picks once (the account ids change to the prod ones); pick them again on dev. Later runs keep them.

Manual run: `docker exec <dev web container> node scripts/sync-dev-user.js`.

## Rollback

1. In Dokploy, roll back the application to the previous image tag (`sha-<full sha>`).
2. Because migrations are backward-compatible, the old image keeps working against the current schema, so no database rollback is needed.
3. Exception: migration 0021 added the `visa_debit` import source (Gmail Visa debit alerts). Rolling back past it requires deleting the `visa_debit` rows of `import_items` first (and, if wanted, the movements they created), because the older release does not know that source.
4. Only restore a database backup if data itself was corrupted, and treat that as a separate, deliberate operation.

## Promotion checks

Before promoting `develop` to `main`, verify on https://dev.gastar.app:

- Sign-up with email verification, login and password reset.
- Accounts: create and edit an account; balances are correct.
- Movements: create income, expense and transfer; category net and the monthly view update.
- Mercado Pago import, if the change touches it.
- Google sign-in, if the change touches it: sign in and sign up with Google. The production `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` stay UNSET until phase 2 (accounts without a password) is merged; only dev sets them.
- `/health` reports the deployed commit SHA.
