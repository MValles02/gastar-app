# Gastar

**Personal finance for Argentina, as a phone-first web app.** It answers two questions: how much money do I have, and how is my month going.

[Open the app](https://web.gastar.app) · [gastar.app](https://gastar.app) · [Features](docs/features.md)

<p align="center">
  <a href="docs/features.md#inicio"><img src="docs/screenshots/readme/inicio-disponible.png" width="260" alt="Inicio: what is left to spend this month, with spending against an even pace"></a>
  <a href="docs/features.md#limits"><img src="docs/screenshots/readme/plan-limites.png" width="260" alt="Plan: category limits with progress bars"></a>
  <a href="docs/features.md#inicio"><img src="docs/screenshots/readme/inicio-gastos.png" width="260" alt="Inicio: the month's top spending categories"></a>
</p>

<p align="center"><a href="docs/features.md">Every screen, with screenshots →</a></p>

## Features

- **Pesos and dollars, kept apart.** Every account has one currency; balances and reports never mix them. A dollar purchase is a transfer with its own rate.
- **Balances you can trust.** Always computed from the movements, never stored.
- **A monthly plan.** Fixed incomes and payments, savings and per-category limits give one number: how much is left to spend this month.
- **Fixed payments that tick themselves off.** A movement with the same description links to its fixed payment and marks it paid.
- **Reports.** Income, spending and result per month, the last 6 months, and spending by category.
- **Alerts.** When the plan or a limit runs over or too fast.
- **Imports.** Mercado Pago payments, Visa and Mastercard purchase alerts from Gmail, and Banco Galicia card statements (PDF) land in one review inbox; remembered choices approve them automatically.
- **Private by account.** Email and password or Google sign-in (public sign-up is currently closed); every user sees only their own data. Installable as a PWA, light and dark themes, Spanish (Argentina) UI.

## Stack

SvelteKit and TypeScript, Postgres with Drizzle ORM, Better Auth, Tailwind CSS with shadcn-svelte, Playwright; shipped as a Docker image.

## Quick start

Needs Docker, Node 24+ and pnpm. Copy `.env.example` to `.env` and set `BETTER_AUTH_SECRET` and `SEED_PASSWORD` first.

```sh
docker compose up -d
pnpm install
pnpm db:deploy
pnpm db:seed
pnpm dev
```

Open http://localhost:5173 and sign in as `demo@gastar.local` with your `SEED_PASSWORD`. More in [deployment.md](docs/deployment.md#local-development).

## Docs

- [Features](docs/features.md): every screen and what it does.
- [Data model](docs/data-model.md): money representation, derived values, ownership, invariants.
- [Deployment](docs/deployment.md): environments, environment variables, local development, rollback.
- [Workflow](docs/WORKFLOW.md): branches, pull requests, CI and releases.
- [AGENTS.md](AGENTS.md): rules for contributors and coding agents.

## License

[MIT](LICENSE)
