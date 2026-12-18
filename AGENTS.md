# Gastar

Personal finance PWA for Argentina. It answers two questions: how much money do I have, and how is my month going.
Sign-up is closed by default (`SIGNUP_OPEN=1` opens it; otherwise users are created with `pnpm user:create`). Sign-in with email + password (email verification required, password reset by link) or Google. Deployed as a Docker image via Dokploy on the user's VPS.

## Documentation

| Need                                                            | File                        |
| --------------------------------------------------------------- | --------------------------- |
| Overview, screenshots, quick start                              | `README.md`                 |
| What each screen does, locale/formatting                        | `docs/features.md`          |
| Money representation, derived values, ownership, invariants     | `docs/data-model.md`        |
| Branching, PRs, CI gate, script contract, deploy flow           | `docs/WORKFLOW.md` (shared) |
| Environments, env vars, Dokploy, rollback, promotion, local dev | `docs/deployment.md`        |

The docs describe current behaviour only; when code changes behaviour, update `docs/features.md` (and its screenshot in `docs/screenshots/` when the screen changes visibly) in the same PR.

## Stack

SvelteKit 3 + TypeScript, Drizzle ORM + Postgres (`src/lib/server/db/schema.ts`), Better Auth (`src/lib/server/auth.ts`), Tailwind 4 + shadcn-svelte (bits-ui) components in `src/lib/components/ui`, Geist Mono via `@fontsource-variable/geist-mono`, Playwright (E2E), pnpm.

## Rules

- Language: code, routes, DB schema, identifiers, comments, commits and docs in English; user-facing UI text in Spanish (es-AR), kept in `src/lib/copy/es.ts`.
- Money: stored as integer minor units (bigint cents); exchange rate as integer hundredths (`rate x 100`); a movement's currency is derived from its account, never stored (`docs/data-model.md`).
- Balances and category net are computed at read time, never persisted (`docs/data-model.md`).
- All account/movement access checks go through one server-side ownership helper (e.g. `canAccessAccount`); no other code path checks ownership (`docs/data-model.md`).
- Migrations: generate with `pnpm db:generate` and commit the files; never hand-edit or edit an already-applied migration; the one exception is a fresh `pnpm db:generate --custom` migration, which may hold hand-written SQL drizzle-kit can't express (views, data backfills) (`docs/WORKFLOW.md`).
- Migrations and rollouts: deploys are start-first (the new container starts while the old one still serves, both on the same DB) and migrations run at container start, so every migration must be backward-compatible with the previous release. Expand/contract: add nullable/defaulted columns first; drop or rename only in a later release, once no running code uses them (`docs/WORKFLOW.md`).
- Branches: `feat/`, `fix/`, `chore/` or `docs/` prefix; feature branches squash-merge into `develop` via PR; `develop` is promoted to `main` by a merge-commit PR (never squash); PR titles follow Conventional Commits (`docs/WORKFLOW.md`).
- Public repo: the repository is public on purpose; never commit secrets, `.env*` (except examples), real user data or non-public infra hostnames/IPs, and never file vulnerabilities as public issues (`docs/deployment.md`).
- `develop` auto-deploys dev.gastar.app on merge; `main` auto-deploys production (web.gastar.app) on merge (`docs/WORKFLOW.md`).
- Design: the visual system lives in code: tokens in `src/app.css`, components in `src/lib/components`; reuse them before adding new ones. Styling is Tailwind utilities on the `@theme` tokens in `src/app.css` (`bg-card`, `px-row-x`, `rounded-card`…), plus its custom utilities: `tone-*` sets `--tone` for `text-(--tone)`/`bg-(--tone)/20`, and `font-size-*` sets a `--text-*` size without Tailwind's line height. No scoped `<style>` blocks outside the generated shadcn parts in `src/lib/components/ui`; a value with no token gets one in `@theme` (ESLint rejects raw colours and arbitrary values where a token exists). UI text stays Spanish (es-AR). Design skills live in `.claude/skills/`, vendored unchanged from [emilkowalski/skills](https://github.com/emilkowalski/skills) (MIT, commit `715c180`): `emil-design-eng` for UI polish and component decisions, `mobile-native` for touch, viewport, input and PWA behavior, `gestures` for drag and drawer interactions (pull-to-refresh, sheets), `review-animations` to review motion, `break-ui` to stress a screen with worst-case data (its toggle and fixture stay dev-only and are not tests). Phone-only behavior (input zoom, safe areas, keyboard, overscroll, tap feedback) is confirmed on a real phone, not only in device emulation. To update a skill, re-copy it from upstream and bump the commit here.
- Testing: unit tests are not required and are not kept in the repo; cover behavior with integration tests or Playwright E2E (`e2e/`). E2E covers money, data, auth and cross-user isolation flows only. No layout/pixel/viewport, animation, touch-target, colour or copy tests; one representative test per error class; no duplicated assertions across specs; no `waitForTimeout` or `networkidle`: before a JS-only control after a full page load, use `gotoHydrated(page, url)` or `waitForHydration(page)` from `e2e/helpers.ts`, which wait for the `data-hydrated` marker the root layout sets on `<html>` once it mounts. Specs start signed in as the demo user from the session the `setup` project saves (`e2e/auth.setup.ts`, `playwright/.auth/`, gitignored): `test.use(signedInAs(email))` picks another seeded user, `test.use(SIGNED_OUT)` none, and `newUser(key)` creates a fresh user for a spec that signs out, changes credentials or asserts exact figures; only `auth.e2e.ts`, `google-sign-in.e2e.ts` and `profile.e2e.ts` sign in through the UI (`submitLogin`). Insert fixtures with `insert`/`withDb` and keep the UI or action for the flow under test. Keep the suite around 125 tests and CI e2e under ~5 min; before adding a test, check it is not already covered.

## Commands

```sh
pnpm dev           # vite dev --host 127.0.0.1 (loopback only)
# git hooks install automatically on `pnpm install` (husky: pre-commit: lint-staged + gitleaks via docker, skipped with a warning if the docker CLI is missing, the commit is blocked if the docker engine is not running; pre-push: prettier --check on files changed vs upstream + pnpm typecheck:fast)
pnpm build         # vite build
pnpm preview       # vite preview of the build
pnpm typecheck     # svelte-kit sync && svelte-check (what CI runs)
pnpm check:watch   # svelte-check in watch mode
pnpm typecheck:fast # same check on TS 7 native (--tsgo-experimental-api; plain --tsgo reports false errors), used by pre-push
pnpm lint          # prettier --check . && eslint .
pnpm format        # prettier --write .
pnpm test:e2e      # playwright test (chromium, then mobile-safari on WebKit; reuses a running `pnpm dev`, else builds with VITE_E2E=1 and serves `node build`; needs a migrated + seeded DB; reads DATABASE_URL from the env or .env and fails without it)
pnpm db:generate   # drizzle-kit generate
pnpm db:deploy     # node scripts/migrate.js (loads .env if present)
pnpm db:seed       # node scripts/seed.js, local demo data (loads .env; requires SEED_PASSWORD)
                   # SEED_MID_MONTH=1 spreads current-month rows over days 1..today (never future-dated) so early-month screens look populated
pnpm test:e2e:setup # pnpm db:seed (CI runs it after db:deploy, before test:e2e)
pnpm ci:env        # node scripts/ci-env.mjs (used by CI)
pnpm db:sync-dev-user # node scripts/sync-dev-user.js, copies one prod user's data to dev (dev app only; docs/deployment.md)
pnpm db:seed-test-user # node scripts/seed-test-user.js [email], a year of data for the dev test user (prueba@gastar.local by default)
pnpm db:studio     # drizzle-kit studio
pnpm user:create   # node scripts/create-user.js (loads .env if present)
pnpm screenshots   # node scripts/screenshots.js, regenerates docs/screenshots/ (docs/deployment.md)
```

## Before declaring work complete

Run the checks `.github/workflows/ci.yml` runs (CI runs `pnpm install --frozen-lockfile` first; run it too when dependencies are missing):

```sh
pnpm lint
pnpm typecheck
pnpm build
```

UI-affecting PRs: run `mobile-native` when touch, viewport or input behavior changed and `review-animations` when motion changed; the PR description names the skills run and what still needs a real-phone check.

Playwright E2E (`pnpm test:e2e`, needs a migrated + seeded DB; CI and any run without a dev server build with VITE_E2E=1 and serve `node build`) runs in CI on pull requests; run it locally when a change touches a flow covered by `e2e/`.
