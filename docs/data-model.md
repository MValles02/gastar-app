# Data model

Postgres through Drizzle. The schema is `src/lib/server/db/schema.ts`, with its CHECK constraints and indexes; migrations are in `drizzle/`. This page covers what the schema alone does not say. For columns, read the schema.

## Money and rates

- Every amount is an integer of **minor units** (cents) in a `bigint` column (`mode: 'number'` in Drizzle). Amounts are positive; the movement type gives the direction.
- A movement has **no currency column**: its currency is its account's (`financial_accounts.currency`, `ARS` or `USD`). A transfer's destination amount is in the destination account's currency.
- An exchange rate is stored as **hundredths of pesos per dollar** (`rate × 100`): "US$1 = $1.500" is `150000`. Typed rates are whole pesos.
- Typed ARS amounts are whole pesos (multiples of 100 cents); USD amounts have up to 2 decimals. Imported amounts keep their cents.
- Conversion (`convertAmount` in `src/lib/money.ts`), integer arithmetic, half up:
  - USD → ARS: `round(amount × rate / 10000)` whole pesos, then × 100.
  - ARS → USD: `round(amount × 100 / rate)` cents.

## Derived values

Nothing below is stored; it is computed at read time.

| Value                     | Definition                                                                                                                                                          | Code                                                       |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Account balance           | initial balance + incomes − outcomes − transfers out (amount) + transfers in (destination amount)                                                                   | `src/lib/server/accounts/balance.ts`                       |
| Saldo total               | sum of every account balance in one currency, archived accounts included; Inicio and each /accounts group total show it                                            | `src/lib/server/dashboard/home.ts`, `accounts/view.ts`     |
| Month result              | incomes − outcomes of the month in one currency; transfers excluded                                                                                                 | `monthNet` in `src/lib/server/accounts/balance.ts`         |
| Category net              | outcomes − incomes in that category, per currency and period; only positive nets are ranked                                                                         | `src/lib/server/categories/spending.ts`                    |
| Plan figures              | Disponible = income − savings − spent − unpaid fixed payments, in pesos, USD at the latest ARS↔USD transfer rate; spent is the month's outcomes minus incomes not linked to a fixed income, per category, never below zero; income is, per currency and category, the higher of the active income rules and what came in (incomes linked to an income rule, in the rule's category, plus unlinked ones in categories of kind income) | `src/lib/server/plan/summary.ts`, `plan/month-plan.ts`     |
| Fixed payment paid        | a movement linked to the rule (`movements.recurring_id`) exists in the current Buenos Aires month, of the rule's type and in its account's currency                 | `paidRecurring` in `src/lib/server/recurring/queries.ts`  |
| Tarjeta sin debitar       | outcomes − incomes approved from credit card items (`import_items` of a Galicia network) on the account, whose statement (the first of the network closing on or after the movement's day) is not uploaded, or is unpaid (`paid_on` null) and not past `due_date`; unknown when the network's last closing is over 40 days old. "En el banco deberías ver" is balance + this | `src/lib/server/accounts/card-pending.ts` |
| Alerts (Avisos)           | worked out from the plan figures on each request                                                                                                                    | `src/lib/server/plan/alerts.ts`                            |

Month boundaries and "today" are in `America/Argentina/Buenos_Aires` (`src/lib/dates.ts`, on `@internationalized/date`).

## Ownership

Every query is scoped to the signed-in user through the helpers in `src/lib/server/access.ts`, and no other code checks ownership:

- `canAccessAccount(userId)`: accounts, by `owner_id`.
- `ownedMovements(userId, fields)`: the base of every movement query. Its origin account join (`ownedOrigin(userId)`, used directly by queries that start from import items) requires the movement's `user_id` and the account's owner to both be the user; being the join condition, a later `.where()` cannot drop it. Updates and deletes filter on `ownedMovementIds(userId)`.
- `ownedDestination(userId)`: the join to a transfer's destination account.
- `canAccessOwn(userId, table)`: every other user-owned table (categories, rules, plans, imports, connections). Plan limits are reached only through their plan.
- `ownedBy` / `userOwned`: set the owner on insert.

## Invariants

1. Amounts are positive integers of cents; the sign comes from the type.
2. Income and outcome movements have a category and no destination, destination amount or rate. Transfers have no category, a destination account different from the origin and a destination amount (DB CHECKs on `movements`); a rate only when the currencies differ (checked by the movement form, `src/lib/server/movements/form.ts`).
3. An account's currency never changes after creation.
4. An account or category referenced by a movement cannot be deleted (FK `restrict`); it is archived instead (`archived_at`). Archived rows still count in balances and reports.
5. Category names are unique per user, case-insensitively.
6. A fixed rule has at most one linked movement per Buenos Aires month (checked when linking, `src/lib/server/recurring/link.ts`); its day of month is 1–31.
7. A user has at most one spending plan per currency, and the app uses only ARS; a category has at most one limit per plan.
8. Imported items are unique per user and external key (and alias key, for an alert and statement line of one purchase), so re-syncs and re-uploads never duplicate them. Nothing touches balances until an item is approved into a movement.
9. Provider tokens (Mercado Pago, Gmail) are stored encrypted (`src/lib/server/imports/token-crypto.ts`) and never sent to the client.
10. Deleting a user removes all their data in one transaction (`src/lib/server/delete-user.ts`). The tables and their FK-safe order are listed once, in `src/lib/shared/user-data.js`, which the seed and dev-sync scripts also use.

## Tables

All in `src/lib/server/db/schema.ts`.

| Table                                         | Holds                                                                                                 |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `user`, `session`, `account`, `verification`  | Better Auth: users, sessions, credentials and OAuth links, email and reset tokens                     |
| `rate_limit`                                  | rate-limit counters (Better Auth's and the app's own), shared by every running container              |
| `financial_accounts`                          | the user's money accounts (named so to avoid Better Auth's `account`)                                 |
| `categories`                                  | categories, with optional kind                                                                        |
| `movements`                                   | incomes, outcomes and transfers; optional link to a fixed rule                                        |
| `recurring_movements`                         | fixed incomes and payments (monthly rules), including installment rules with an end month            |
| `spending_plans`                              | the monthly plan: savings amount or percent, every month or one month                                 |
| `plan_category_limits`                        | per-category limits of a plan, each in its own currency                                               |
| `import_items`                                | imported transactions waiting for review, approved or rejected                                        |
| `import_rules`                                | remembered review choices that suggest and auto-approve items                                         |
| `import_settings`                             | the user's "Importar desde" date                                                                      |
| `mp_connections`, `mp_sync_state`             | Mercado Pago link (encrypted tokens, receiving account), sync cursors and the queued release report                              |
| `gmail_connections`                           | Gmail link (encrypted tokens)                                                                         |
| `galicia_connections`                         | the accounts Banco Galicia statements land on                                                         |
| `card_statements`                             | uploaded statements, by a hash of the statement number (the PDF is never stored), with closing, due date (null when unknown) and the day the user marked it as paid                     |
| `import_cards`, `card_alerts`                 | cards seen in Gmail alerts and their settings; parsed alerts                                          |
