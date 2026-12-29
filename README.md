# Gastar

**Personal finance for Argentina, as a phone-first web app.** It answers two questions: how much money do I have, and how is my month going.

[Open the app](https://web.gastar.app) · [gastar.app](https://gastar.app) · [Every screen](docs/features.md) · [Docs](#docs)

[![CI](https://github.com/MValles02/gastar-app/actions/workflows/ci.yml/badge.svg)](https://github.com/MValles02/gastar-app/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

<p align="center">
  <a href="docs/features.md#inicio"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/readme/inicio-dark.png"><img src="docs/screenshots/readme/inicio-light.png" width="260" alt="Inicio: what is left to spend this month, with spending against an even pace"></picture></a>
  <a href="docs/features.md#plan"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/readme/plan-dark.png"><img src="docs/screenshots/readme/plan-light.png" width="260" alt="Plan: fixed incomes and payments, savings and category limits"></picture></a>
  <a href="docs/features.md#reportes"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/readme/reportes-dark.png"><img src="docs/screenshots/readme/reportes-light.png" width="260" alt="Reportes: the month's result, the last 6 months and spending by category"></picture></a>
</p>

## What it does

- **Pesos and dollars, kept apart.** Every account has one currency; balances and reports never mix them. Buying dollars is a transfer with its own rate.
- **Balances you can trust.** Always computed from the movements, never stored.
- **A monthly plan.** Fixed incomes and payments, savings and per-category limits give one number: how much is left to spend this month. A setup wizard suggests the payments that already repeat.
- **Fixed payments that tick themselves off.** A movement with the same description links to its fixed payment and marks it paid.
- **Reports.** Income, spending and result per month, the last 6 months, and spending by category.
- **Alerts.** When the plan or a limit runs over or too fast.
- **Imports.** Mercado Pago payments, Visa and Galicia Mastercard purchase alerts from Gmail, and Banco Galicia card statements (PDF) land in one review inbox; remembered choices approve them automatically.
- **Private by account.** Email and password or Google sign-in; every user sees only their own data. Installable as a PWA, light and dark themes, Spanish (Argentina) UI.

## Status

A personal project. Sign-up at web.gastar.app is closed; accounts are created by hand ([how](docs/deployment.md#creating-users)). The code is open so it can be read, run locally and self-hosted.

## Stack

SvelteKit and TypeScript, Postgres with Drizzle ORM, Better Auth, Tailwind CSS with shadcn-svelte, Playwright; shipped as a Docker image.

## Quick start

Needs Docker, Node 24+ and pnpm.

```sh
pnpm install
cp .env.example .env    # then set BETTER_AUTH_SECRET (openssl rand -base64 32)
docker compose up -d    # Postgres on 127.0.0.1:5432
pnpm db:deploy          # run migrations
pnpm db:seed            # demo data
pnpm dev                # http://localhost:5173
```

Sign in as `demo@gastar.local` with the `SEED_PASSWORD` from `.env`. More in [deployment.md](docs/deployment.md#local-development).

## Docs

| Doc                                    | What it covers                                                   |
| -------------------------------------- | ---------------------------------------------------------------- |
| [Features](docs/features.md)           | Every screen and what it does, with screenshots                  |
| [Data model](docs/data-model.md)       | Money representation, derived values, ownership, invariants      |
| [Deployment](docs/deployment.md)       | Environments, environment variables, local development, rollback |
| [Testing](docs/testing.md)             | What to test, E2E helpers and signed-in users                    |
| [Workflow](docs/WORKFLOW.md)           | Branches, pull requests, CI and releases                         |
| [AGENTS.md](AGENTS.md)                 | Rules for contributors and coding agents                         |

## Contributing and security

Issues and pull requests are welcome; read [AGENTS.md](AGENTS.md) and [WORKFLOW.md](docs/WORKFLOW.md) first. Pull requests target `develop`.

Report vulnerabilities privately through a [GitHub security advisory](https://github.com/MValles02/gastar-app/security/advisories/new), never as a public issue.

## License

[MIT](LICENSE)
