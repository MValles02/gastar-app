# gastar-app

## Production

Build the image:

```sh
docker build -t gastar-app .
```

Env vars required at runtime:

| Variable             | Notes                                                |
| -------------------- | ----------------------------------------------------- |
| `DATABASE_URL`        | Postgres connection string                            |
| `BETTER_AUTH_SECRET`  | Strong secret, e.g. `openssl rand -base64 32`         |
| `BETTER_AUTH_URL`     | Public https URL of the app; email links are built from it                           |
| `ORIGIN`              | Same public https URL (adapter-node CSRF check)       |
| `ADDRESS_HEADER`      | `CF-Connecting-IP`. The app refuses to start in production without it |
| `RESEND_API_KEY`      | Resend API key restricted to the sending domain. The app refuses to start in production without it |
| `EMAIL_FROM`          | Bare sender address on a domain verified in Resend, e.g. `no-reply@yourdomain`. The app refuses to start in production without it |
| `MP_CLIENT_ID`        | Optional. Mercado Pago application client id. The Mercado Pago link is on only when `MP_CLIENT_ID`, `MP_CLIENT_SECRET` and `MP_TOKEN_KEY` are all set. The application must list `<ORIGIN>/profile/mercado-pago/callback` as a redirect URL |
| `MP_CLIENT_SECRET`    | Optional. Mercado Pago application client secret (secret, never commit or log it) |
| `MP_TOKEN_KEY`        | Optional. Key that encrypts users' Mercado Pago tokens (secret): base64 of 32 bytes, e.g. `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`. The app refuses to start in production if it is set with another length. If it is lost or changed, every user must link again |
| `MP_AUTH_BASE_URL`    | Optional, tests only. Mercado Pago authorization base URL (default `https://auth.mercadopago.com`) |
| `MP_SYNC_INTERVAL_HOURS` | Optional. Whole hours between automatic payment syncs run inside the server process, on the full hour (default `1`, `0` = no automatic sync at all). The release report runs automatically only once a day, at 08:00 Buenos Aires (Mercado Pago emails the account owner each time). The first run is ~1 minute after start and also requests the day's report if it was missed. Only active when the Mercado Pago link is on. E2E sets it to `0`. |
| `MP_API_BASE_URL`     | Optional, tests only. Mercado Pago API base URL (default `https://api.mercadopago.com`) |
| `MP_REPORT_POLL_MS`   | Optional, tests only. Milliseconds between report-ready checks (default `15000`) |
| `MP_REPORT_TIMEOUT_MS` | Optional, tests only. Milliseconds to wait for a report before giving up (default `300000`) |
| `GOOGLE_CLIENT_ID`    | Optional. Google OAuth client id. "Continuar con Google" is on only when `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are both set; setting just one makes the app refuse to start in production. The Google client must list `https://<host>/api/auth/callback/google` as an authorized redirect URI |
| `GOOGLE_CLIENT_SECRET` | Optional. Google OAuth client secret (secret, never commit or log it) |
| `SIGNUP_OPEN`         | Optional. `1` opens public sign-up (email and Google). Unset, nobody can create an account from the app: `/signup` says sign-up is closed and a Google sign-in with no account is refused. Production leaves it unset |
| `GOOGLE_DISCOVERY_URL` | Optional, tests only. OpenID discovery document URL (default `https://accounts.google.com/.well-known/openid-configuration`) |
| `GMAIL_CLIENT_ID`     | Optional. Client id of a separate Google Cloud project/OAuth client for the Gmail link (never the sign-in `GOOGLE_*` client). The Gmail link is on only when `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET` and `GMAIL_TOKEN_KEY` are all set. The client must list `https://<host>/profile/gmail/callback` as an authorized redirect URI and the `gmail.readonly` scope; while the app is unverified, Google warns users ("Google no verificó esta app") |
| `GMAIL_CLIENT_SECRET` | Optional. Gmail OAuth client secret (secret, never commit or log it) |
| `GMAIL_TOKEN_KEY`     | Optional. Key that encrypts users' Gmail tokens (secret): base64 of 32 bytes, generated like `MP_TOKEN_KEY` (`node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`). The app refuses to start in production if it is set with another length. If it is lost or changed, every user must link again |
| `GMAIL_AUTH_BASE_URL` | Optional, tests only. Google authorization base URL (default `https://accounts.google.com`) |
| `GMAIL_API_BASE_URL`  | Optional, tests only. Google token/revoke base URL (default `https://oauth2.googleapis.com`); also the Gmail API base URL of the card-alert sync (default `https://gmail.googleapis.com`) |
| `GMAIL_SYNC_INTERVAL_MINUTES` | Optional. Minutes between automatic Gmail card-alert syncs run inside the server process (default `15`, `0` = no automatic sync). The first run is ~1 minute after start. Only active when the Gmail link is on. E2E sets it to `0`. |
| `PROD_READONLY_DATABASE_URL` | Dev app only. Read-only connection string to the production DB (secret), used by `scripts/sync-dev-user.js`; see `docs/deployment.md` "Dev data sync" |
| `DEV_SYNC_EMAIL`      | Dev app only. Email of the prod user whose data is copied to dev |
| `DEV_SYNC_TARGET_EMAIL` | Dev app only, optional. Email of the dev user that receives the copy (default `DEV_SYNC_EMAIL`) |
| `PORT`                | Port to listen on (default `3000`)                    |

`CF-Connecting-IP` is trustworthy only because the origin accepts Cloudflare IPs only (firewall ipset); if the origin is ever exposed directly, the header is spoofable.

Migrations run automatically on container start and must be backward-compatible
with the previously running version (rolling deploys may briefly run old and
new code against the same schema).

The Content-Security-Policy is report-only; violations are posted to `/csp-report` and logged as `csp-violation` lines.

### Email (Resend)

Sign-up requires email verification and password reset is by link, both sent through Resend.

1. Verify the sending domain in Resend and add its DNS records (SPF/MX, DKIM, optional DMARC).
2. Create an API key restricted to that domain and set `RESEND_API_KEY` and `EMAIL_FROM`.

In dev with no key, emails go to an in-memory outbox at `/dev/outbox?to=<email>` (404 in production or when a key is set).
Auth rate limits are in-memory and reset on deploy.

### Creating users

Sign-up is closed unless `SIGNUP_OPEN=1`, so the owner creates each user. To create a pre-verified user from inside the running container
(e.g. via the Dokploy container terminal):

```sh
docker exec -it <container> node scripts/create-user.js <email> "<name>"
```

## Local development

Windows quick start (PowerShell).

1. Prerequisites: Docker Desktop (WSL2 backend; run `wsl --install` and reboot if WSL is missing), running; Node and pnpm. A native Postgres 17 also works if `DATABASE_URL` points at a localhost DB with role/db `gastar` (the seed refuses non-localhost URLs).
2. Install dependencies; the Chromium download is only needed for `pnpm test:e2e`:

   ```powershell
   pnpm install
   pnpm exec playwright install chromium
   ```

3. Create `.env` and set `BETTER_AUTH_SECRET` to the output of this command (works in any shell):

   ```powershell
   Copy-Item .env.example .env
   node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
   ```

4. Start Postgres, migrate, seed and run:

   ```powershell
   docker compose up -d     # Postgres on 127.0.0.1:5432
   pnpm db:deploy
   pnpm db:seed             # demo data; safe to re-run (resets only the demo user)
   pnpm dev                 # http://localhost:5173
   ```

`pnpm db:seed` requires `SEED_PASSWORD` (set in `.env`, see `.env.example`; it exits 1 without it). Demo login: `demo@gastar.local` (override with `SEED_EMAIL`) / your `SEED_PASSWORD`.
The seed refuses to run unless `DATABASE_URL` points at localhost and is safe to re-run.

Two opt-in flags seed a non-local DB (e.g. dev) without creating users:

- `SEED_ALLOW_REMOTE=1` skips only the localhost check (`NODE_ENV=production` is still refused).
- `SEED_EXISTING_USER=<email>` seeds that existing user: deletes only their app data (not login rows), skips password and the second demo user.

`pnpm test:e2e` needs the migrated + seeded DB. Locally it reuses a running `pnpm dev` if there is one; otherwise, and always in CI, it builds with `VITE_E2E=1` and serves `node build`. In CI it is the `e2e` check, required on PRs to `develop` and `main` (`docs/WORKFLOW.md`).
