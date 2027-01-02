# Features

What Gastar does today, screen by screen, in the order a user meets them. The UI is in Spanish (es-AR); screen and button names below are quoted as they appear. Screenshots are the light theme at 390 px wide, numbered in the order of this page, all from one data state: the local demo data (`pnpm db:seed`) plus a few import fixtures. `pnpm screenshots` regenerates them ([deployment.md](deployment.md#local-development)).

Where a rule lives in code, the file is named so it can be checked. When this page and the code disagree, the code wins: fix this page.

- [Signing in](#signing-in)
- [Layout and navigation](#layout-and-navigation)
- [Inicio](#inicio)
- [Movimientos](#movimientos)
- [Cuentas](#cuentas)
- [Categorías](#categorías)
- [Plan](#plan)
- [Reportes](#reportes)
- [Avisos](#avisos)
- [Imports](#imports)
- [Perfil](#perfil)
- [Other routes](#other-routes)
- [Formatting](#formatting)

## Signing in

<p>
<img src="screenshots/01-login.png" width="240" alt="Ingresar">
<img src="screenshots/02-signup.png" width="240" alt="Crear cuenta, closed">
<img src="screenshots/03-forgot-password.png" width="240" alt="Recuperar contraseña">
<img src="screenshots/04-verify-email.png" width="240" alt="Expired verification link">
<img src="screenshots/05-reset-password.png" width="240" alt="Nueva contraseña">
</p>

- **Ingresar** (`/login`) and **Crear cuenta** (`/signup`) are tabs of one entry screen.
- **Sign-up is closed unless the server has `SIGNUP_OPEN=1`** (`signupOpen` in `src/lib/server/auth.ts`). Closed, Crear cuenta shows only "Por ahora no estamos abriendo cuentas nuevas. Si ya tenés una, ingresá.", the sign-up endpoints refuse, and a Google sign-in for an email with no account returns to Ingresar with that same message. Existing users still sign in with a password or Google; new users are created with `pnpm user:create` ([deployment.md](deployment.md#creating-users)). Open (as in `.env.example`), sign-up asks for a name, email and a password of at least 8 characters, and Google sign-in can create the account.
- **Email verification** is required before a password sign-in. After an open sign-up the screen asks the user to check their email and offers a rate-limited resend. The link lasts 24 hours; an expired one (`/verify-email`) offers a new link.
- **Password reset** (`/forgot-password`, `/reset-password`) is by emailed link, valid for 1 hour. The confirmation never says whether the address has an account.
- **Google sign-in** ("Continuar con Google") shows only when the server has `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. Only a Google-verified email is accepted. It joins an existing account of the same email only when that account is verified too. Only the name and email are kept.
- Emails go through Resend; in local development they land in an in-memory outbox (see [deployment.md](deployment.md#local-development)).
- Auth endpoints are rate limited (`src/lib/server/constants.ts`, `RATE_LIMITS`). Code: `src/lib/server/auth.ts`, `src/lib/server/auth-forms.ts`.

## Layout and navigation

- A floating bottom bar with **Inicio**, **Movimientos**, **Plan**, **Reportes** and a round **+** that opens a new movement.
- On desktop (1024px wide and up) a side menu replaces the bottom bar: **Nuevo movimiento**, the same four screens, then **Pendientes**, **Cuentas**, **Categorías**, **Vinculaciones** and the user's initials to [Perfil](#perfil) (the top bar then shows only the bell). Content widens to two or three columns: Inicio puts Disponible beside its tiles and Gastos beside Últimos movimientos; Plan and Reportes keep their totals across the top with the lists or the chart and categories side by side. Phones and tablets keep the single column.
- Every app screen has a top bar. Tab screens show their title, a bell to [Avisos](#avisos) (with a dot when there are alerts) and the user's initials, which open [Perfil](#perfil); other screens have a back button to their parent.
- New and detail screens (a movement, an account, a limit…) open as **drawers** over the current screen. On desktop they slide in from the right as a side panel beside the screen. Loading a drawer URL directly opens the parent with the drawer on top. Drawers need JavaScript.
- Back and the system back gesture return to the previous screen; screens change without custom page animations. In the installed iOS app, pulling a tab screen down from the top refreshes its data (Android and browsers have their own pull-to-refresh).
- A URL that matches no screen, or a screen that fails to load, shows "No encontrado" or "Algo salió mal" with a button back to Inicio.
- Detail drawers are also the editors: they show the same form as the "new" drawer, filled in, and **Guardar** saves every change at once, closes the drawer and toasts "Guardado." (no undo). Closing any form drawer with unsaved changes (the X, a tap outside, a swipe, Escape, the back button or gesture, or its **Movimientos** link) asks "¿Descartar los cambios?" first; without changes it closes right away. The delete-account form never asks. What can't change (an account's currency, a fixed payment's type, a limit's category and currency) is shown locked. Archivar / Desactivar and Eliminar sit below the form.

## Inicio

<img src="screenshots/06-home.png" width="300" alt="Inicio">

`/`. Greets the user, then works on one currency at a time (**Pesos | Dólares** tabs, kept in the `currency` cookie):

- **Disponible**: the plan's available amount for the month, always in pesos (on Dólares its label reads "Disponible en pesos"), with a day-by-day chart of variable spending against an even pace. Without a plan: "Sin plan este mes".
- **Saldo total**: the sum of every account in the currency, archived ones included. Links to [Cuentas](#cuentas).
- **Resultado**: this month's income minus outcomes in the currency; transfers do not count.
- **Pagos fijos pagados**: "$paid de $total" for this month's active fixed payments in the currency, with a ring. Hidden when there are none.
- **Gastos de {mes}**: the top 3 categories by net spending (outcomes minus incomes in that category), with a link to Reportes. Hidden when there is no spending.
- **Últimos movimientos**: the latest 6 movements in the currency, with "Ver todos".
- A capsule "N movimientos pendientes" links to [Pendientes](#imports) when there are import items to review.

Code: `src/lib/server/dashboard/home.ts`.

## Movimientos

<p>
<img src="screenshots/07-movements.png" width="240" alt="Movimientos">
<img src="screenshots/08-movement-filters.png" width="240" alt="Filtros">
</p>

`/movements`. A search box (description, ignoring case and accents; it covers every date unless a range is chosen) and a **Filtros** drawer: currency (Ambas, Pesos, Dólares), type (Todos, Gastos, Ingresos, Transf.), a date range (Todas, Este mes (the default without a search; it includes movements dated after today), Mes pasado, Últimos 30 días or Personalizado, a calendar whose month and year selects run from 2000 to the current year), accounts and categories. The button shows how many filters are on; the drawer's button counts the matching movements ("Ver N movimientos"). An account filter fixes the currency to that account's.

The list is grouped by day; each day heading shows that day's income minus outcomes per currency (transfers excluded), over every movement the filters match. Movements dated after today, which already count in the balances, come first in one **Próximos** group with their total, each row with its date. 50 rows per page.

### New movement

<img src="screenshots/09-new-movement.png" width="300" alt="Nuevo movimiento">

The **+** opens "Nuevo movimiento" over the current screen; saving closes it, toasts "Movimiento guardado." and briefly highlights the new movement in the list.

- Type: **Gasto**, **Ingreso** or **Transf.**
- Amount, description, category (not for transfers), account (for a transfer, "Desde" and "Hacia"), date (default today).
- Categories and accounts can be created from inside the pickers.
- **Repetir todos los meses** (income and outcome only): also creates a monthly fixed payment or income with the same values, due on the movement's day, already paid for this month.
- A new income or outcome links itself to a matching fixed payment (see [Plan](#plan)).

### Movement detail and transfers

<img src="screenshots/10-transfer.png" width="300" alt="Transfer detail">

Tapping a row opens its detail drawer: the movement form with every field editable (type included), saved with **Guardar**, plus **Eliminar** (with confirmation, permanent). Income and outcome details also offer the fixed payment they are linked to, which can be changed or removed while the type and the account's currency stay as saved.

A transfer between accounts of **different currencies** asks for the rate ("Cotización", always US$1 = $X, whole pesos). The amount in the destination ("En destino") is computed from it, not typed ([conversion rules](data-model.md#money-and-rates)). A same-currency transfer has no rate. Transfers never count as income or spending and have no category. Code: `src/lib/money.ts` (`convertAmount`), `src/lib/server/movements/`.

## Cuentas

<p>
<img src="screenshots/11-accounts.png" width="240" alt="Cuentas">
<img src="screenshots/12-account-detail.png" width="240" alt="Account detail">
<img src="screenshots/13-new-account.png" width="240" alt="Nueva cuenta">
</p>

`/accounts`, reached from Perfil. Accounts are grouped under Pesos and Dólares, each group with its currency's Saldo total (every account, archived included, whatever the search or filters show). Search and a Filtros drawer (currency, "Mostrar archivadas"). The **+** in the top bar opens the **Nueva cuenta** drawer; with no accounts yet, the empty screen offers **Crear cuenta** instead.

An account has a name, currency, initial balance, icon and color. Its balance is computed from its movements ([formula](data-model.md#derived-values)). The currency is set at creation and never changes.

The detail drawer edits name, icon and color and initial balance (the currency is fixed), links to the account's movements, and offers **Archivar** / **Desarchivar**. **Eliminar** is offered only when no movement uses the account ([archive vs delete](#categorías)). Archived accounts cannot be picked for new movements.

**Ajustar saldo** (active accounts) opens a drawer over the detail to match the balance to the real one. You type how much there is (zero and negative are fine; whole pesos in an ARS account), the drawer shows the difference ("Se registra un gasto de $3.500.") and you pick a category that fits it. Saving adds an ordinary movement dated today, described "Ajuste de saldo": an outcome when money is missing, an income when there is more. It counts in Plan and Reportes and is edited or deleted like any other. The server works the difference out again when it saves, so sending it twice adds one movement. Typing the balance as shown is not a difference, even when a peso balance has hidden cents. An account with approved credit card imports also shows a note: those purchases are already deducted, even if the bank has not debited them yet; when the amount is known (below), the note says how much to subtract from what the bank shows. Code: `src/lib/server/accounts/adjust.ts`.

**Tarjeta sin debitar**: an approved credit card purchase leaves the balance on its own date, but the bank debits it when the statement is paid. For accounts with purchases from Banco Galicia statements or credit card alerts, the detail shows under the balance how much is still to be debited and **En el banco deberías ver** (balance plus that amount). The balance itself does not change.

- A purchase belongs to the first uploaded statement of its network that closes on or after its date. It stops being pending when that statement is marked as paid, or the day after its due date. A purchase no statement covers yet is pending.
- Each statement not yet past its due date has **Ya lo pagué**. One mark covers the whole statement, pesos and dollars, so it shows on both accounts. It creates no movement. The statement then reads "Pagado", with a button to undo it, until its due date passes.
- When a network's last statement closed more than 40 days ago (or it has purchases but no statement while another network has one), what is pending is unknown: the detail shows only **Subí el último resumen**, a link to [Banco Galicia](#sources). With no statement ever uploaded it shows nothing.
- A statement uploaded before due dates were stored counts as debited; uploading it again fills its due date.
- It assumes the statement is paid in full. Two cards of the same network are not told apart, and purchases typed by hand are not counted.

Code: `src/lib/server/accounts/card-pending.ts`.

## Categorías

<p>
<img src="screenshots/14-categories.png" width="240" alt="Categorías">
<img src="screenshots/15-category-detail.png" width="240" alt="Category detail">
<img src="screenshots/16-new-category.png" width="240" alt="Nueva categoría">
</p>

`/categories`, reached from Perfil. Categories are grouped under Gastos, Ingresos and Ambos, each row with its net for the current month per currency. Search and a Filtros drawer ("Mostrar archivadas", kind Todas, Gastos or Ingresos, and currency Ambas, Pesos or Dólares, which changes the amounts shown, not the rows). The **+** in the top bar opens the **Nueva categoría** drawer; with no categories yet, the empty screen offers **Crear categoría** instead.

A category has a unique name (case-insensitive), icon, color and a kind: Gasto, Ingreso or Ambos (no kind). The category picker has a search box and groups categories by kind, the movement's own kind first, then the Ambos ones. Categories are shared by both currencies. The detail drawer shows the category's net for a month (with month arrows), links to the category's movements (every date, or only the month when it was opened from Reportes or picked with the arrows) and edits name, icon, color and kind with **Guardar**; a kind that some of its movements don't fit is disabled ("Tiene movimientos, solo se puede cambiar a Ambos.").

**Archive vs delete**, for categories and accounts alike: **Archivar** hides it from the pickers ("Deja de aparecer al registrar movimientos") and can be undone; **Eliminar** is offered only while no movement uses it (invariant 4 in [data-model.md](data-model.md#invariants)). Code: `src/lib/server/lifecycle.ts`.

## Plan

<img src="screenshots/17-plan.png" width="300" alt="Plan">

`/plan`. One monthly plan per user, always in pesos. It is the only place the app converts dollars to pesos, at the **plan rate**: the rate of the latest ARS↔USD transfer. Without one, dollar items stay out of the totals and a note says so.

Tiles:

- **Disponible** = Ingresos − Ahorro − Gastado − Por pagar. Below zero it shows in red, like every negative amount. Beside it, a status: "Te pasaste" when it is below zero; else how many limits are over ("2 límites pasados"); else "Vas bien", or nothing when spending runs faster than the month. Code: `planPill` in `src/lib/plan.ts`.
- **Ingresos**: per currency and category, the active fixed incomes or what came in this month, whichever is higher. A salary not collected yet counts as planned, one collected in parts counts once, and extra income (an aguinaldo, a freelance job) adds up as soon as it is recorded. When it differs from the fixed incomes, the tile shows them below ("Fijos $X"). What came in is every income linked to a fixed income (counted in that fixed income's category) plus the unlinked incomes in categories of kind Ingresos; an unlinked income in an Ambos category is a reimbursement (see Gastado), and transfers never count.
- **Por pagar**: active fixed payments not paid yet this month.
- **Ahorro**: a fixed amount or a percent of Ingresos (extra income included); opens the savings drawer.
- **Gastado**: all of this month's outcomes, both currencies, archived accounts included. Within a category, incomes not linked to a fixed one (a friend paying back) offset spending, never below zero.
- **Dólar**: the plan rate and the day of the transfer it comes from ("Última operación · 14 ago", with the year when it is not the current one), or "Sin cotización".

Below the fixed payments, **Próximos meses** ("A montos de hoy") lists the six months after the current one with what each leaves free: active fixed incomes − fixed payments − cuotas that reach that month − savings (a percent applies to the fixed incomes; a plan for this month only saves nothing later). It uses today's amounts and plan rate: it guesses no raises, inflation or aguinaldo, and leaves out what came in this month and the limits. Each row shows "Pagos $X · Cuotas $Y" (Cuotas only when there are any), and a negative amount is red. It shows only with a plan and at least one active fixed income or payment.

Code: `src/lib/server/plan/summary.ts` (`planSummary`), `src/lib/server/plan/projection.ts` (`projectMonths`), `src/lib/server/plan/month-plan.ts`.

### Fixed incomes and payments

<p>
<img src="screenshots/18-plan-recurring.png" width="240" alt="Fixed payment detail">
<img src="screenshots/19-new-recurring.png" width="240" alt="Nuevo pago fijo">
</p>

"Ingresos fijos" and "Pagos fijos" are monthly rules: description, amount (in the account's currency), day of the month (1–31, clamped to the month's last day), account and category. Each row shows "Pagado · día N" / "Cobrado · día N" once a movement linked to it exists this month, else its day and account. A payment in cuotas shows its last month instead of the account ("Día 12 · hasta mar 2027"), also once paid.

- A new income or outcome links itself to an active rule of the same type and currency when the descriptions match (ignoring case and accents) and the rule has no movement that month yet. A rule has at most one linked movement per month. The link can also be set by hand on the movement or in an import review.
- When a linked **payment** differs from the rule's amount, the rule takes the new amount and shows the previous one ("Antes $X"). Incomes never change their amount this way.
- A rule is inactive when it, its account or its category is archived; it is listed under "Inactivos" with the reason and does not count in the plan. A rule created from a purchase in cuotas ends by itself after its last cuota.
- The **+** of each section opens **Nuevo ingreso fijo** / **Nuevo pago fijo** (Pago or Ingreso, amount, description, category, account, day of the month).
- The detail drawer edits every field but the type (with **Guardar**) and offers **Desactivar**/**Activar** and **Eliminar** (registered movements stay).

Code: `src/lib/server/recurring/`.

### Limits

<p>
<img src="screenshots/20-plan-limit.png" width="240" alt="Limit detail">
<img src="screenshots/21-new-limit.png" width="240" alt="Nuevo límite">
</p>

"Límites" caps a category's monthly spending, in pesos or dollars (one limit per category). Spending in the other currency converts at the plan rate. Payments linked to an active fixed payment do not count toward limits. Each row shows the spent amount, a bar and the percent spent, colored by pace. Every limit or plan percent (here, in the detail and in Avisos) is the whole percent rounded down (`wholePercent` in `src/lib/plan.ts`), so 99.6 % reads 99 %. The **+** of Límites opens **Nuevo límite**: a category without a limit, Pesos or Dólares, and the amount. The detail edits the amount (with **Guardar**), suggests "Usar promedio" (the average of the last 3 full months) and deletes the limit.

### Savings and setup

<p>
<img src="screenshots/22-plan-savings.png" width="240" alt="Ahorro">
<img src="screenshots/23-plan-empty.png" width="240" alt="Sin plan">
</p>
<p>
<img src="screenshots/24-plan-setup-1.png" width="180" alt="Crear plan, Ingresos">
<img src="screenshots/25-plan-setup-2.png" width="180" alt="Crear plan, Pagos fijos">
<img src="screenshots/26-plan-setup-3.png" width="180" alt="Crear plan, Ahorro">
<img src="screenshots/27-plan-setup-4.png" width="180" alt="Crear plan, Límites">
<img src="screenshots/28-plan-setup-5.png" width="180" alt="Crear plan, Resumen">
</p>

- **Ahorro** (`/plan/savings`): "Monto" (whole pesos) or "% del ingreso".
- Without a plan, Plan shows "Sin plan" with **Crear plan** above the fixed incomes and payments; when a one-month plan has ended it first says "Tu plan de {mes} terminó.".
- **Crear plan** (`/plan/setup?step=N`): a 5-step wizard. Ingresos, Pagos fijos, Ahorro (this step creates the plan), Límites ("Usar sugeridos" fills averages for every category without a limit) and Resumen (Ingresos, as in the plan's tile, and every Pagos fijos of the month), where "Usar este plan todos los meses" decides whether the plan repeats or covers only this month.
- **Detectamos que se repiten** (step 2): outcomes with the same description, account and category exactly once in each of the last 3 full months, whose amount changes at most 30 % from one month to the next (raises pass, everyday spending does not), not linked to a fixed payment and with no fixed payment of that description (inactive ones included), are suggested with their latest amount and day. Tapping one opens Nuevo pago fijo filled in with them. Code: `recurringSuggestions` in `src/lib/server/plan/month-plan.ts`.
- "Eliminar plan" deletes the plan and its limits, never the fixed rules.

## Reportes

<img src="screenshots/29-reports.png" width="300" alt="Reportes">

`/reports`. One currency at a time (same tabs as Inicio) and one month (`?month=YYYY-MM`, arrows or a tap on a bar; never a future month):

- **Resultado**, **Ingresos** and **Gastos** of the month (transfers excluded, archived accounts included). Under Gastos, a grey line compares spending without fixed payments with the month before: "Sin pagos fijos, $12.000 más que al 14 de nov".
  - The current month counts from day 1 to today against the same days of the month before (up to its last day when it is shorter); expenses dated later are left out. A closed month compares whole months ("más que en octubre").
  - Only outcomes with no linked fixed payment count, and refunds don't lower them. Each currency is compared on its own, with no inflation adjustment.
  - Nothing is shown when the month before has no such spending in those days.
- **Últimos 6 meses**: income and outcome bars ending at the selected month.
- **Por categoría**: every category with positive net spending, with its share (percentages always add up to 100) and amount, each linking to the category for that month.

Code: `src/lib/server/dashboard/reports.ts`, `src/lib/server/categories/spending.ts`.

## Avisos

<img src="screenshots/30-notifications.png" width="300" alt="Avisos">

`/notifications`, from the bell. Alerts are computed from the plan when a page loads; nothing is stored, so there is no read state. Only with a plan for this month:

- The plan, when Disponible is below zero (or savings plus fixed payments exceed income), or when spending runs faster than the month.
- Each limit that is over or going fast.

Each row shows the percent of the cap (rounded down, as on Plan). Over comes before fast. Each row opens the plan or the limit. Fixed payments never alert. With nothing to show: "Todo en orden". Code: `src/lib/server/plan/alerts.ts`.

## Imports

Imported transactions never touch balances until approved. They wait as **items** in one inbox, whatever their source.

### Pendientes

<p>
<img src="screenshots/31-imports.png" width="240" alt="Pendientes">
<img src="screenshots/32-import-review.png" width="240" alt="Import review">
</p>

`/imports`, opened from the Inicio capsule or from the **Pendientes** row at the top of [Vinculaciones](#sources) (with the pending count, shown once a source is set up). Items are grouped by day. A row with a suggestion has a quick approve (with Deshacer); "Aprobar N sugeridos" approves them all. Tapping a row opens **Revisar movimiento**: type, description, category or counter account, an optional fixed payment to link, "Recordar para {comercio}", **Aprobar**, and a **Descartar** row below the form (with confirmation) to discard the item for good.

- **Rules**: approving with "Recordar" on remembers the choice for that merchant (or counterparty, or kind of item). Later items that match are pre-filled and marked as suggested.
- **Automatic approval**: after every sync or statement upload, items a rule recognizes are approved with the rule's values. The **Aprobados solos** section at the bottom of Pendientes lists the items approved automatically in the last 30 days, each with **Deshacer**. An undone item is never auto-approved again.
- Undoing an approval deletes the created movement and returns the item to pending, unless the movement was edited or deleted meanwhile.
- Cards seen in Gmail alerts that are not set up yet are listed first ("Visa ••4821", **Elegir**); each opens its card settings ([Sources](#sources)).
- **No está en el resumen**: Gmail alert items missing from a later uploaded Galicia statement, each with **Descartar** or **Dejar**.
- With a Mercado Pago or Gmail link, a **Sincronizar** button runs a sync now and a status line shows the last one.

Code: `src/lib/server/imports/` (`approve.ts`, `rules.ts`, `automatic.ts`).

### Sources

<p>
<img src="screenshots/33-vinculaciones.png" width="240" alt="Vinculaciones">
<img src="screenshots/34-mercado-pago.png" width="240" alt="Mercado Pago">
<img src="screenshots/35-gmail.png" width="240" alt="Gmail">
<img src="screenshots/36-galicia.png" width="240" alt="Banco Galicia">
</p>

Sources are set up from Perfil → **Vinculaciones** (`/profile/vinculaciones`), which opens with the Pendientes row and one row per source with its state (Vincular, Conectado, Reconectar, Configurar, Configurado). Only when Mercado Pago or Gmail is available, it also holds **Importar desde**, the earliest date automatic imports reach (at most 12 months back), saved with **Guardar** and locked while a sync runs.

- **Mercado Pago** (only when `MP_CLIENT_ID`, `MP_CLIENT_SECRET` and `MP_TOKEN_KEY` are set; otherwise hidden and its routes 404). `/profile/mercado-pago` shows **Vincular** (OAuth to the user's own account), then the link state, **Desvincular** and the pesos account it lands on: the user picks the pesos account it lands on (saved with **Guardar**). Payments sync every hour by default (net of fees; refunds become separate items). Withdrawals, transfers out and daily yields come from the Mercado Pago release report, requested once a day; Mercado Pago can take hours to generate it, so every sync checks the queued one until it lands (up to 23 hours), and the inbox keeps a notice meanwhile. Tokens are stored encrypted. Code: `src/lib/server/imports/mercado-pago/`.
- **Gmail card alerts** (only when `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET` and `GMAIL_TOKEN_KEY` are set). `/profile/gmail` shows **Vincular** (read-only Gmail access, a separate Google client from sign-in), then the linked address, **Desvincular** and one row per card seen in alerts. Every 15 minutes by default it reads Visa purchase alerts and Banco Galicia Mastercard alerts, accepting only mails Gmail authenticated for the sender (DKIM and DMARC). Only the parsed fields are stored, never the mail. Alerts of a new card wait until the user sets the card up (`/profile/gmail/cards/[card]`: credit or debit, and its accounts). A purchase in cuotas books the first cuota and creates a fixed payment for the rest. Code: `src/lib/server/imports/gmail/`, `src/lib/server/imports/card-alerts.ts`.
- **Banco Galicia statements** (always on). `/profile/galicia` picks the pesos account (and optionally the dollar one), saved with **Guardar**, then **Subir resumen** uploads a Visa or Mastercard statement PDF (up to 5 MB and 20 pages). The PDF is parsed in memory and never stored. It must reconcile to the cent with its total, or nothing is imported. Each purchase becomes an item (cuotas dated at the closing date), and taxes and perceptions net into one "Impuestos y percepciones" item per currency. Its due date is stored to tell [what the bank has not debited yet](#cuentas); one that cannot be right is left empty and the statement is still imported. Uploading the same statement again never duplicates items. Statement lines and the Gmail alert of the same purchase are matched into one item (`src/lib/server/imports/galicia/matching.ts`). Code: `src/lib/server/imports/galicia/`.

Both link pages show **Reconectar** when the provider stops accepting the stored token.

## Perfil

<p>
<img src="screenshots/37-profile.png" width="240" alt="Perfil">
<img src="screenshots/38-profile-password.png" width="240" alt="Contraseña">
<img src="screenshots/39-profile-delete.png" width="240" alt="Darme de baja">
</p>

`/profile`, from the initials in the top bar of every tab screen:

- **Datos**: Cuentas and Categorías (with their active counts) and Vinculaciones.
- **Cuenta**: **Nombre** (edited in a drawer, saved with **Guardar**) and **Contraseña** (current and new; changing it signs out every other session). A Google-only user sees "Crear contraseña", allowed within 5 minutes of signing in; later it asks to confirm with Google first.
- **Apariencia**: Claro, Oscuro or Sistema.
- **Cerrar sesión**.
- **Darme de baja**: asks for the password (or a fresh Google sign-in) and deletes the user and all their data in one transaction, immediately and for good. Code: `src/lib/server/delete-user.ts`.

## Other routes

Routes with no screen of their own:

- `/movements/count` (GET): `{"count": N}` for the Filtros drawer's "Ver N movimientos".
- `/profile/mercado-pago/callback`, `/profile/gmail/callback`: OAuth returns of the [import links](#sources).
- `/currency` (POST): saves the Pesos | Dólares choice in the `currency` cookie and returns to the screen it came from.
- `/logout` (POST): signs out and goes to Ingresar.
- `/health`: `{"status":"ok","sha":"<commit>"}`, or 503 when the database does not answer.
- `/csp-report` (POST): logs a Content-Security-Policy violation report and answers 204.
- `/dev/*`: local development helpers only ([deployment.md](deployment.md#local-development)).

## Formatting

- Locale `es-AR`; time zone `America/Argentina/Buenos_Aires` for "today", month boundaries and default dates (`src/lib/locale.ts`, `src/lib/shared/runtime.js`).
- Currencies: pesos `$1.234.568` (never decimals), dollars `US$1.234,56`. Amounts are never summed across currencies, except in the Plan.
- Amount colors: green income, red outcome, blue transfer; no minus sign.
- Typed amounts: whole pesos, dollars with up to 2 decimals (comma as separator). Imported amounts keep their cents and display rounded.
- Dates show as "Hoy", "Ayer" or a short day ("dom 11 oct", with the year when it is not the current one; `shortDay` in `src/lib/locale.ts`). Date inputs are a custom Spanish calendar; weeks start on Monday.
