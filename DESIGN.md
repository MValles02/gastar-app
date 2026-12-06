---
name: Gastar
description: Private personal ledger for Argentina.
colors:
  primary: 'oklch(0.5029 0.102 165.62)'
  primary-dark: 'oklch(0.432 0.095 166.913)'
  link: 'oklch(0.5029 0.102 165.62)'
  link-dark: 'oklch(0.8 0.11 166)'
  on-primary: 'oklch(0.979 0.021 166.113)'
  on-primary-dark: 'oklch(0.979 0.021 166.113)'
  background: 'oklch(0.955 0.02 85)'
  background-dark: 'oklch(0.147 0.004 49.25)'
  surface: 'oklch(0.98 0.012 85)'
  surface-dark: 'oklch(0.216 0.006 56.043)'
  surface-raised: 'oklch(0.98 0.012 85)'
  surface-raised-dark: 'oklch(0.216 0.006 56.043)'
  muted: 'oklch(0.925 0.022 82)'
  muted-dark: 'oklch(0.268 0.007 34.298)'
  text: 'oklch(0.2344 0.0136 72.15)'
  text-dark: 'oklch(0.985 0.001 106.423)'
  text-muted: 'oklch(0.5013 0.0205 72.86)'
  text-muted-dark: 'oklch(0.709 0.01 56.259)'
  border: 'oklch(0.8934 0.0232 84.59)'
  border-dark: 'oklch(1 0 0 / 10%)'
  border-strong: 'oklch(0.6942 0.0274 78.84)'
  border-strong-dark: 'oklch(0.553 0.013 58.071)'
  positive: 'oklch(0.4731 0.1066 145.54)'
  positive-dark: 'oklch(0.809 0.1238 145.55)'
  negative: 'oklch(0.5214 0.2052 29.32)'
  negative-dark: 'oklch(0.704 0.191 22.216)'
  warning: 'oklch(0.555 0.163 48.998)'
  warning-dark: 'oklch(0.879 0.169 91.605)'
  transfer: 'oklch(0.4661 0.0907 248.6)'
  transfer-dark: 'oklch(0.7685 0.0808 250.59)'
  swatch-green: 'oklch(0.4731 0.1066 145.54)'
  swatch-green-dark: 'oklch(0.7698 0.0974 155.88)'
  swatch-teal: 'oklch(0.4812 0.0726 188.69)'
  swatch-teal-dark: 'oklch(0.7643 0.0853 191.69)'
  swatch-sky: 'oklch(0.4709 0.0813 230.38)'
  swatch-sky-dark: 'oklch(0.7808 0.0823 225.91)'
  swatch-blue: 'oklch(0.4661 0.0907 248.6)'
  swatch-blue-dark: 'oklch(0.7685 0.0808 250.59)'
  swatch-indigo: 'oklch(0.4525 0.1036 273.44)'
  swatch-indigo-dark: 'oklch(0.7542 0.0859 275.98)'
  swatch-violet: 'oklch(0.4555 0.1025 293.42)'
  swatch-violet-dark: 'oklch(0.7534 0.0962 294.95)'
  swatch-plum: 'oklch(0.4537 0.1045 337.26)'
  swatch-plum-dark: 'oklch(0.7604 0.0943 338.13)'
  swatch-pink: 'oklch(0.4915 0.1322 1.21)'
  swatch-pink-dark: 'oklch(0.7864 0.0949 356.25)'
  swatch-red: 'oklch(0.482 0.1301 30.29)'
  swatch-red-dark: 'oklch(0.7807 0.0989 31.81)'
  swatch-orange: 'oklch(0.5608 0.1393 47.62)'
  swatch-orange-dark: 'oklch(0.809 0.1022 62.68)'
  swatch-amber: 'oklch(0.5307 0.11 58.79)'
  swatch-amber-dark: 'oklch(0.8048 0.1089 70.54)'
  swatch-ochre: 'oklch(0.5487 0.1025 88.11)'
  swatch-ochre-dark: 'oklch(0.8198 0.1093 95.99)'
  swatch-olive: 'oklch(0.5017 0.1008 117.85)'
  swatch-olive-dark: 'oklch(0.8109 0.1151 116.88)'
  swatch-brown: 'oklch(0.4525 0.0565 57.6)'
  swatch-brown-dark: 'oklch(0.7621 0.0625 60.14)'
  swatch-slate: 'oklch(0.4546 0.0316 251.94)'
  swatch-slate-dark: 'oklch(0.7605 0.0326 252.75)'
  swatch-gray: 'oklch(0.4694 0.0108 78.22)'
  swatch-gray-dark: 'oklch(0.7686 0.0126 79.77)'
typography:
  body:
    fontFamily: "'Geist Mono Variable', ui-monospace, monospace"
    fontSize: '0.9375rem'
    fontWeight: 400
    lineHeight: 1.5
  headline:
    fontFamily: "'Geist Mono Variable', ui-monospace, monospace"
    fontWeight: 600
    lineHeight: 1.2
  title:
    fontFamily: "'Geist Mono Variable', ui-monospace, monospace"
    fontSize: '1.25rem'
    fontWeight: 600
    lineHeight: 1.5
  label:
    fontFamily: "'Geist Mono Variable', ui-monospace, monospace"
    fontSize: '0.8125rem'
    fontWeight: 400
    lineHeight: 1.5
rounded:
  md: '0.625rem'
  card: '1.25rem'
  pill: '999px'
spacing:
  space-1: '0.25rem'
  space-2: '0.5rem'
  space-3: '0.75rem'
  space-4: '1rem'
  space-5: '1.5rem'
  space-6: '2rem'
  space-8: '3rem'
components:
  button-default:
    backgroundColor: '{colors.primary}'
    textColor: '{colors.on-primary}'
    typography: '{typography.label}'
    rounded: '{rounded.pill}'
    padding: '0 1.25rem'
    height: '50px'
  button-outline:
    backgroundColor: transparent
    textColor: '{colors.text}'
    typography: '{typography.label}'
    rounded: '{rounded.pill}'
    padding: '0 1.25rem'
    height: '50px'
  input:
    backgroundColor: '{colors.background}'
    textColor: '{colors.text}'
    typography: '{typography.body}'
    rounded: '{rounded.md}'
    padding: '0.25rem 0.625rem'
    height: '2rem'
  card:
    backgroundColor: '{colors.surface}'
    textColor: '{colors.text}'
    rounded: '{rounded.card}'
    padding: '1.25rem'
  nav-item:
    textColor: '{colors.text-muted}'
    height: '2.75rem'
  nav-item-active:
    textColor: '{colors.text}'
  nav-fab:
    backgroundColor: '{colors.primary}'
    textColor: '{colors.on-primary}'
    rounded: '{rounded.pill}'
    size: '4rem'
  profile-link:
    backgroundColor: '{colors.surface}'
    textColor: '{colors.text}'
    rounded: '{rounded.pill}'
    size: '2.75rem'
  segmented-control:
    backgroundColor: transparent
    textColor: '{colors.text-muted}'
    typography: '{typography.label}'
    rounded: '{rounded.pill}'
  segmented-control-selected:
    backgroundColor: '{colors.surface}'
    textColor: '{colors.text}'
    rounded: '{rounded.pill}'
    height: '2.25rem'
  empty-media-icon:
    backgroundColor: '{colors.muted}'
    textColor: '{colors.text}'
    rounded: '{rounded.md}'
    size: '2rem'
  top-bar:
    backgroundColor: '{colors.background}'
    textColor: '{colors.text}'
    typography: '{typography.headline}'
    padding: '1rem 1.5rem 0.75rem'
---

# Design System: Gastar

## Overview

**Creative North Star: "The Private Ledger"**

Gastar is a calm, precise, personal book of accounts. Numbers lead, and color appears only at moments that matter. The tone is the classic, serious-bank feel from PRODUCT.md, a durable brand commitment rather than a style option. The single theme comes from the shadcn/ui preset bJMUTPE2, adapted: light is warm cream (a cream page with lighter-cream cards, no pure white anywhere), dark is stone near-black, the primary is emerald, and both themes are first-class. The app keeps its own positive, transfer and swatch colours, a primary-coloured focus ring, and a stronger `border-strong` for form-control contrast. The visual language is shadcn/ui-like: soft shadowed cards, small radii and compact controls.

The system is quiet and layered. Tonal surfaces, hairline borders and a small shadow scale carry structure, type weight carries hierarchy, and the FAB marks the primary action. Buttons and navigation are compact and confident: small radii, a firm 2px focus ring, a slight press scale, and a clear dimmed disabled state.

**Key Characteristics:**

- Warm cream neutrals with an emerald primary in light, stone near-black with a deeper emerald primary in dark, switched by token swap only (`light-dark()` in `app.css`).
- One typeface (Geist Mono) everywhere, body, headings, titles and amounts, with weight, not size, doing most of the hierarchy work.
- Lists and sections sit on soft shadowed surface cards over the page (no edge in light, a hairline in dark); a two-step shadow scale (`--shadow-1`, `--shadow-lift`) plus the tab bar glass (`--shadow-glass`).
- Movimientos, Plan, Reportes and Inicio sit on the page surface under a `tab` or `home` header; the signed-out screens have no top bar or band: a centred column on the page surface; amounts keep the currency symbol at the amount's own size.
- Motion explains changes only, on four shared tokens (see Motion); every screen is a sheet, a page, a nested sheet or a confirm dialog by one rule (see Presentation).
- Pill (999px) action buttons, 50px tall; 0.625rem radius fields; 10px rounded-square icon tiles; 1.25rem cards; 20px confirm dialogs.
- Tabular numerals for every amount.

## Colors

Warm cream neutrals and an emerald primary, plus three semantic tones for money direction.

The theme is switched via `data-theme` on `<html>` (`light`, `dark`, or absent for system), with `prefers-color-scheme` as the fallback when the attribute is absent. In dark, the neutrals are stone near-black and the primary is a deeper emerald (`primary-dark`) with the same pale on-primary. The `-dark` tokens in the frontmatter are the dark-theme values of the same roles.

### Primary

- **Emerald** (`primary`): Primary buttons, the center FAB, the wordmark mark, the active nav icon, the focus ring and the signed-out screens' submit button; text on it is `on-primary` (5.33:1 in light, 7.25:1 in dark). Dark: deeper emerald (`primary-dark`).

### Neutral (cream, stone in dark)

- **Cream** (`background`): Page background. Dark counterpart: stone near-black (`background-dark`).
- **Light Cream** (`surface`): Cards and fields, lighter than the page; never pure white. Dark counterpart: `surface-dark`.
- **Raised Cream** (`surface-raised`): Layers above a surface, such as the BottomDrawer (popover fill) and ConfirmDialog (stock shadcn `AlertDialog`, popover fill). Dark counterpart: `surface-raised-dark`.
- **Warning** (`warning`): Amber text and tint of the `warning` StatusPill tone (due today or soon); `--warning` in `app.css`, mapped to the Tailwind `warning` colour. Dark counterpart: `warning-dark`.
- **Muted** (`muted`): A warm-tinted fill for the active tab pill, hover and press fills (rows, secondary button, top-bar avatar). Dark counterpart: `muted-dark`.
- **Ledger Ink** (`text`): Body text. Dark counterpart: `text-dark`.
- **Muted Ink** (`text-muted`): Labels and inactive nav items. Dark counterpart: `text-muted-dark`.
- **Hairline** (`border`): 1px borders on bars, cards and dividers. Dark counterpart: `border-dark`.
- **Control Edge** (`border-strong`): 1px edges of form controls, at least 3:1 against the surface. Dark counterpart: `border-strong-dark`.
- **On primary** (`on-primary`): Text on primary fills. Dark counterpart: `on-primary-dark`.

### Semantic

- **Positive** (`positive`): Income amounts. Dark: `positive-dark`.
- **Negative** (`negative`): Outcome amounts (and negative balances), error messages and destructive actions. Dark: `negative-dark`.
- **Transfer** (`transfer`): Transfer amounts (blue). Dark: `transfer-dark`.

### Swatches

- **Account and category swatches** (`--swatch-<key>`, defined with `light-dark()` in `app.css`, values in the frontmatter): sixteen user-pickable accent colours for IconBadge, Meter and the color picker, in picker order: green Verde, teal Turquesa, sky Celeste, blue Azul, indigo Índigo, violet Violeta, plum Ciruela, pink Rosa, red Rojo, orange Naranja, amber Ámbar, ochre Ocre, olive Oliva, brown Marrón, slate Pizarra, gray Gris. The key is what the database stores (`toSwatchKey`; no DB enum), so existing keys never change.
- **Tints** are derived, never tokens: IconBadge fills a `color-mix` 14% of the swatch over the surface.
- **Contrast** (light value vs light surface, dark value vs dark surface / dark page / its 14% tint over the dark surface; WCAG ratios): light is a glyph colour (3:1 needed), dark text-like use needs 4.5:1 on surface and page and 3:1 on the tint. Every swatch passes; the lowest are light orange 4.62 and light ochre 4.63 (both still above 4.5).

| Key    | Light / Dark / Dark on bg / Dark on tint |
| ------ | ---------------------------------------- |
| green  | 6.06 / 8.78 / 9.91 / 6.69                |
| teal   | 5.91 / 8.58 / 9.68 / 6.58                |
| sky    | 6.29 / 8.95 / 10.10 / 6.80               |
| blue   | 6.52 / 8.44 / 9.53 / 6.47                |
| indigo | 7.11 / 7.88 / 8.90 / 6.11                |
| violet | 7.13 / 7.75 / 8.75 / 6.02                |
| plum   | 7.32 / 7.82 / 8.83 / 6.07                |
| pink   | 6.33 / 8.56 / 9.67 / 6.54                |
| red    | 6.52 / 8.44 / 9.53 / 6.47                |
| orange | 4.62 / 9.46 / 10.68 / 7.09               |
| amber  | 5.14 / 9.36 / 10.57 / 7.03               |
| ochre  | 4.63 / 10.06 / 11.35 / 7.44              |
| olive  | 5.49 / 9.93 / 11.22 / 7.37               |
| brown  | 7.06 / 8.10 / 9.15 / 6.24                |
| slate  | 6.87 / 8.18 / 9.24 / 6.29                |
| gray   | 6.46 / 8.39 / 9.48 / 6.42                |

### Named Rules

**The No Divider Lines Rule.** Rows, sections, stats, month headers, form and drawer actions and the sticky header are separated by spacing (padding or gap), never by a rule line. Outlines stay: inputs, buttons, cards and containers keep their borders, and form rows and the hero amount capsule mark focus by filling with `--muted` (no ring).

**The Form Row Rule.** Every form is one `Group` of rows: a muted inline label at the left (an optional neutral icon before it), the value at the right, the same `--space-row-x` padding as a `Row`. Typed fields use `Field`, choices use `Picker` rows; there are no stacked labels and no "Ej.:" placeholders. A hint or error sits under the row, indented to the label text, with no trailing period on hints. Focus fills the row with `--muted`; inputs draw no ring. Row titles stay `--text`; only typed-in field labels are muted.

**The Action Colour Rule.** Primary marks actions, selection and focus: button fills, the FAB, the active nav icon and the focus ring. Inline text links ("Olvidé mi contraseña", "Ver todos", "Limpiar filtros") use the `--link` token (primary #0B7656 in light, a lighter green in dark for contrast) with no underline; navigation rows and the back link use the text colour.

**The Control Edge Rule.** Controls are identified by their edge: inputs, selects and the option picker trigger use `border-strong`. Cards, bars and dividers stay on the hairline `border`. The segmented control has no track; its selected pill carries the hairline edge.

**The Token Rule.** Colors come from the theme tokens; never hardcode a hex in a component.

**The Amount Colour Rule.** Amount colour carries direction, never a sign: expense `negative` (red), income `positive` (green), transfer `transfer` (blue), decimals in the same colour as the whole part. Balances use `balanceTone` (neutral ink, red when negative). `signTone` (green/red by sign) is only for nets and Resultado. Green is only for income amounts and yellow (`warning`) only for warnings; statuses ("Pagado") are muted and unknown or "Elegir" glyphs neutral.

**The Currency Naming Rule.** Amounts read `$` and `US$`; currency names are words ("Pesos", "Dólares" in toggles), never ARS or USD in the UI. The exchange rate reads `US$1 = $1.332`. A cross-currency transfer row or hero leads with the origin amount; the destination amount appears only in "En destino".

**The Date Rule.** One formatter, `shortDay` in `src/lib/locale.ts`, for every date: "Hoy", "Ayer", "lun 1 dic", "1 nov". The year shows only when it is not the current year ("1 nov 2025"); no dd/mm/yyyy.

## Typography

**Display Font:** none
**Body Font:** Geist Mono (with ui-monospace, monospace fallback), a variable font loaded via @fontsource-variable/geist-mono, used for body, headings, titles and amounts.

**Character:** A single monospaced family, so amounts and columns align naturally. Hierarchy comes from weight and a short size scale. Weights are 400, 500 and 600 only (never 700; `strong` and `b` are 600).

| Token               | Size | Use                                                               |
| ------------------- | ---- | ----------------------------------------------------------------- |
| `--font-size-xs`    | 12px | Caption, meta, badges                                             |
| `--font-size-sm`    | 13px | Secondary text, sub-lines, labels, section titles, chips          |
| `--font-size-base`  | 15px | Body (set on `body`), rows, values, buttons, row amounts          |
| `--font-size-value` | 18px | Tile values (Inicio tiles), one line, no wrap                     |
| `--font-size-lg`    | 20px | Headings: sheet and dialog titles, detail titles, currency prefix |
| `--font-size-title` | 22px | Titles of the signed-out screens                                  |
| `--font-size-xl`    | 28px | Page titles                                                       |
| `--font-size-hero`  | 36px | Display: big amounts, including the amount input                  |
| `--font-size-input` | 16px | Every text input, textarea and select (16px prevents iOS zoom)    |

The Tailwind `text-xs/sm/base/lg` utilities map to the same tokens in `@theme`, so shadcn parts land on 12/13/15/20; inputs use `text-(length:--font-size-input)`.

### Hierarchy

- **Headline** (600, h1 to h3, 1.2, letter-spacing -0.01em): Page and section headings.
- **Title** (600, 20px): The "Gastar" wordmark text on the login screen.
- **Page title** (500, 28px, 1.2): The `PageHeader` h1 on every screen.
- **Body** (400, 15px, 1.5): Default text. Fields are 16px.
- **Label** (400, 13px): Form labels in muted ink, and error text in the negative color. Buttons use 13px at weight 500.
- **Hero** (`--font-size-hero`, 36px): The large balance or amount figure on the dashboard, account detail and movement detail, sized `clamp(1.5rem, 9vw, var(--font-size-hero))` so it shrinks on narrow screens, with the currency symbol raised at half size. Hero numbers are left-aligned everywhere (a `Tile` hero included). Inicio scopes its Disponible hero to 56px (`--font-size-hero` overridden on its section; `Amount` still shrinks to fit).

### Named Rules

**The Tabular Rule.** Every money amount uses `font-variant-numeric: tabular-nums` (the `.amount` class) so columns align.

## Layout

Mobile-first single column with no layout breakpoints; no narrow-width tweaks. `.content` is the `--content-width` (560px) column (`--auth-width`, 25rem, is the signed-out column), which the floating tab bar shares (see Navigation). `.content` sets `--gutter` (`space-5`) as its inline padding; the page top bar bleeds out to the content edges with a negative `--gutter` margin. The segmented control options shrink (`min-width: 0`, `space-1` side padding), wrap labels with `overflow-wrap: anywhere` instead of clipping, and keep the 2.75rem hit area. The page top bar is sticky (z-index 9, inside `.content`) only on viewports at least 40em tall (`@media (min-height: 40em)`; `em` is the browser text size, so large text or zoom turns it off and the bar scrolls away); under the same query `html` has a `scroll-padding-top` so focused elements stay clear of it, and the tab bar is fixed above the home indicator (z-index 10). On the tab screens the content's bottom padding is `--tabbar-clearance` plus 1rem so nothing hides under the bar; other screens keep `calc(space-8 + 4.5rem + env(safe-area-inset-bottom))`. The signed-out screens (`AuthPage`) are a `--auth-width` (25rem) column centred horizontally with the content centred vertically, with safe-area padding on all four sides. Spacing is a short rem scale (`space-1` to `space-6`, plus `space-8`); page padding is `space-5`. The browser theme color follows the page background (cream / stone near-black); the PWA manifest `theme_color` is a cream (`#f6efe1`).

### Tokens

Raw tokens live in `:root` and are exposed through `@theme inline` as Tailwind keys, so `size-control`, `px-gutter` and `gap-group` work. They are declared but unused until the components adopt them; adding them changes nothing on screen.

- **Size scale** (rem, today's px at 16px): `--size-glyph-chip` 1.25rem, `--size-lead` 2.25rem, `--size-hero` 3.5rem, `--size-control` (= `--tap-target`, 2.75rem), `--size-field` 3.25rem, `--size-nav` 3.75rem; icons `--icon-sm` 1.125rem, `--icon-md` 1.375rem, `--icon-lg` 1.5rem. Tailwind: `size-*`, `w-*`, `h-*` with `glyph-chip`, `lead`, `hero`, `control`, `field`, `nav`, `icon-sm`, `icon-md`, `icon-lg`.
- **Spacing roles:** `--space-gutter` (`space-5`, the page inline padding), `--space-group` (`space-5`, the gap between page sections), `--space-row-x` (`space-3`) and `--space-row-y` (0.625rem), the shadcn `Item` padding. Tailwind: `px-gutter`, `gap-group`, `px-row-x`, `py-row-y`.
- **Money tones:** `--tone-income` (`--positive`), `--tone-expense` (`--negative`), `--tone-neutral` (`--text`); light and dark come from the referenced tokens. Tailwind: `text-tone-income`, `text-tone-expense`, `text-tone-neutral`.

## Elevation & Depth

Depth comes from layering first, shadow second. The page (cream) is the base; lists and sections sit on surface cards (lighter cream) with a soft shadow; sheets sit on the raised surface. Shadows are soft and small, and money direction colours are never affected by them.

### Elevation Scale

- **Level 0, page** (`--bg`): No shadow.
- **Level 1, card** (`--shadow-1`: a 1px close shadow plus a 20px soft one, `0 1px 2px` at 0.03 and `0 6px 20px -8px` at 0.08 black in light; `0 1px 2px` at 0.2 and no soft layer in dark): `Card`, `ListCard` and `DetailCard` (surface fill, `--card-edge`, 1.25rem radius, clipped overflow). `--card-edge` is transparent in light (the shadow separates the card) and the `--border` hairline in dark; inside a drawer (`[data-slot='drawer-content']`) it is the hairline in both, because a light drawer is the same colour as a card. Used for list pages, dashboard sections, and forms; the signed-out screens use no card.
- **Level 2, raised** (no shared token): Modal layers. Sheets (drawers) have no shadow: the popover fill and the scrim separate them from the page. `ConfirmDialog` (the stock shadcn alert dialog) carries its own `0 20px 50px -10px` shadow at 0.4 black.
- **Lift** (`--shadow-lift`: light `0 6px 16px rgb(0 0 0 / 0.2)`; dark `0 6px 16px rgb(0 0 0 / 0.6)` plus a 1px border-token edge): The "+" FAB only; it stays the most prominent element of the tab bar.

### Dark Theme

Dark (stone near-black with emerald primary) does not rely on black shadows, which vanish on dark backgrounds. Elevation is expressed by lighter surface steps (`--bg` < `--surface` < `--surface-raised`), the hairline border as a subtle edge, and a faint inset top highlight on raised layers; the drop shadows are kept light-touch except the FAB lift.

### Row Feedback

An `Item` row (a link or button via the `child` snippet) fills with `muted` on hover (links only, stock shadcn `hover:bg-muted`) and while pressed (links and buttons, `app.css`), and shows the stock 3px focus ring. Rows are stock shadcn `Item.Media`, `Item.Content` (`Item.Title`, `Item.Description`) and `Item.Actions`; there is no row scale.

### Named Rules

**The Layering Rule.** Group rows and sections into a surface card (`Card` or `ListCard`); do not leave lists directly on the page background. Use the lowest elevation level that separates the layer.

## Shapes

Three radii: `--radius` 0.625rem (`rounded.md`) for fields and field-like triggers; `--radius-card` 1.25rem (`rounded.card`) for cards (Tailwind's `rounded-xl` stays 14px and is not used for cards); and a full pill (`rounded.pill`, 999px) for action buttons, the tab bar, the FAB and the avatar (a 2.75rem circle). Category and account icon tiles (`IconBadge`) are 10px rounded squares at every size, never circles; confirm dialogs use a 20px radius. The wordmark mark is an 8px-radius square, the empty-state badge a 2rem muted rounded square and the signed-out status icon a 3.5rem card-radius square. Borders are always 1px, in the border token (cards use `--card-edge`).

Press feedback: opacity, colour and fills change in `--dur-fast` on `--ease-out` (see Motion). When `prefers-reduced-motion: no-preference` also holds, `transform` is added so pressed buttons scale to 0.98 and nav items, the FAB and chips to 0.96; with reduced motion there is no press scale.

## Motion

Motion explains a change (something appeared, moved or was replaced); it never decorates. Only `transform` and `opacity` animate, UI motion stays under 300ms, and nothing animates on typing or on the numbers (Inicio's amounts, the amount field).

- **Tokens** (`app.css` `:root`): `--ease-out` `cubic-bezier(0.23, 1, 0.32, 1)` for anything entering, leaving or changing state; `--ease-drawer` `cubic-bezier(0.32, 0.72, 0, 1)` for things that travel (page transitions, the segmented thumb, edge-swipe back and pull-to-refresh springs); `--dur-fast` 120ms (press feedback, colour, fades), `--dur-base` 200ms (appear, list slides, the segmented thumb), `--dur-slow` 280ms (page transitions, springs, meters and report bars). Use the tokens, never a literal duration or curve; spinners are the exception (linear, constant).
- **Helpers** (`src/lib/motion.ts`, the same values for Svelte transitions): `in:appear` (fade plus a 4px rise, base) for things that show up in place: field errors (`Field.Error` carries it), empty states, the signed-out screens' notes ("Contraseña actualizada.", "Enviamos otro enlace."), Inicio blocks that come and go on refresh; `in:fade` (fast) for content replacing content in the same spot: the movement form's type-dependent rows, the frequent-category chips, the filter badge, a new filter or page of Movimientos; `animate:slide` with `recordOffsets` for keyed lists that nest (Movimientos' months, days and rows), so rows close the gap after a delete and open it on undo instead of jumping. Elements only animate in; leaving is instant, so a list never holds two states at once.
- **Page transitions:** Screens change with a page transition (View Transitions API, `app.css`), `--dur-slow` on the iOS-like `--ease-drawer`: opening a child screen slides it in from the right while the old one drifts left and dims; going back reverses it; switching tabs (only by tapping the bar: there is no tab swipe) slides both pages the full width on the same curve, toward the target's side of the bar (Inicio, Movimientos, Plan, Reportes: a tab to the right enters from the right and pushes the old page out left, a tab to the left the reverse), since tabs are peers; re-tapping the current tab does nothing. The tab bar shows only on the four tab screens, so a child screen reaches a tab through its back control and slides back; other replaces to another screen crossfade in `--dur-base` on `--ease-out`. Changes within one screen (month, currency, filters, search) update in place with no transition, since taps are ignored while one runs. The header and tab bar crossfade in place instead of sliding. With reduced motion every page transition is a 100ms crossfade with no movement; there is none without browser support, or when the browser already animated the back swipe.
- **Edge-swipe back:** In the installed PWA (standalone display mode only; a Safari tab already has the system swipe) a touch starting within 20px of the left edge and dragging right moves the whole page with the finger (`edgeSwipeBack`, `src/lib/edge-swipe-back.ts`, on the `(app)` layout's `main`): a surface-coloured page with a soft left shadow slides over the background. The gesture is claimed after 10px only when horizontal travel is at least 1.5x the vertical, so vertical scroll, horizontal scrollers that are scrolled, inputs, sliders and text selections keep their touches. Past 35% of the width, or a flick (over 0.5px/ms and 40px), the page finishes sliding out (0.2s) and the screen's own back or close control is clicked (same pop-or-replace logic as the button, with no second page transition); otherwise it springs back in 0.28s on the same curve. It exists only where the header has a back or close control (never on tabs or auth screens) and never while a drawer or dialog is open. With reduced motion the page does not follow the finger; release past the threshold still navigates.
- **Pull-to-refresh:** It exists only in the installed iOS app (`navigator.standalone` and standalone display mode), which has no native one; Android and browser tabs keep the browser's own, so the root's `overscroll-behavior` stays untouched (`pullRefresh`, `src/lib/pull-refresh.ts`, on the `(app)` layout's `main`; indicator `PullIndicator`). On the four tab screens only (child screens are details and forms, where a reload could clobber input and edge-swipe back owns the gestures), with the document at the top, a drag claimed after 10px with vertical travel at least 1.5x the horizontal moves the content down with iOS rubber-band resistance while the header stays put, uncovering a 2rem surface-coloured circle below it: an arrow that fades in and turns with the pull and points up in `--primary` once armed at 72px. At the top a downward move is cancelled while it may still be ours, so the iOS bounce never doubles it. Release past 72px holds the content at 56px with a spinner while the screen's data reloads (`refreshAll`, at least 0.4s so it does not flash; a failure shows the error toast "No se pudo actualizar."), then settles back in 0.28s on the shared curve; below it the content springs back in 0.28s, and a finger landing on it mid-spring catches it. Drawers, dialogs, inputs, sliders, text selections and any element that scrolls on its own keep their touches. The indicator is `aria-hidden`; a polite status line announces "Actualizando…" and "Actualizado". With reduced motion the content does not move and the indicator only fades in in place (static spinner); release past the threshold still refreshes.
- **Reduced-motion and swipe tokens:** `--dur-reduced` (100ms) is the page transitions' duration under `prefers-reduced-motion` (`DUR_REDUCED` in `src/lib/constants.ts` mirrors it); `--shadow-swipe` is the edge shadow of a page dragged by edge-swipe back (`edge-swipe-back.ts` reads it).
- **Bars:** `Meter` and the Reportes month bars are full-size fills slid by a transform inside a clipping track (`translateX` / `translateY`), so a change glides on the GPU and the rounded end keeps its shape.
- **Reduced motion:** nothing moves; fades stay (100ms for `appear`, page transitions and the movement list's fade), the segmented thumb snaps, and the meter and bar fills jump.

## Copy

All user-facing text (es-AR) lives in one typed catalogue, `src/lib/copy/es.ts`; the server error messages are in it already and screen text moves in as each screen is restyled.

- **Structure:** `es` is `as const`, grouped by area: `common` (`tooManyAttempts`, `fields`, `amount`), `auth`, `home`, `movements`, `accounts`, `categories`, `plan`, `reports`, `imports`, `profile`, `emails`. Errors sit under `<area>.errors`; sync, OAuth and Galicia upload messages under `imports` and `profile`. `Copy` is its type.
- **Helpers:** `plural(n, one, other)` picks the word (singular only for 1) and `countOf(n, one, other)` gives "3 cuentas". Amounts arrive already formatted by `formatMoney` (`FormattedAmount`); the catalogue never formats.
- **Imports:** `es.ts` imports only `../constants.ts` at runtime (limits in messages come from there) and types from `../money.ts`. App code imports `#lib/copy/es.ts`; the E2E specs import `../src/lib/copy/es` and assert the catalogue value instead of a literal, so rewording a message needs no spec edit.

## Components

Shared components live in `src/lib/components/`.

### Base components

`src/lib/components/base/` holds the building blocks; screens compose them and never restyle them. Each is imported by file path. Their text comes from `src/lib/copy/es.ts`, their sizes and colours from the tokens below.

- `Amount`: a money value. Sizes `inline`, `row`, `tile`, `hero` (hero fits its container); tone `income`, `expense`, `neutral` (zero is always neutral); the sign is for screen readers only; the currency symbol is never shrunk, hero included.
- `Button`: pill button or link. Variants `primary` (filled green) and `outline` (transparent, bordered); sizes `md`, `sm` (a row's quick-action pill). See Buttons for the app-wide rules.
- `CircleButton`: round icon control with an accessible label, an optional count `badge` and an optional `dot` (a `--link` dot at the top right). Tones `surface`, `ghost`, `on-primary`, `primary` (filled, `--on-primary` icon) and `danger` (`--negative` icon). `size` `md` (44px: headers, sheet and page controls) or `sm` (28px: section actions such as the SectionLabel `action`).
- `EmptyState`: the icon in a `--size-hero` circle on `--muted`, one line of text and an optional action. Every caller gets the circle.
- `Field`: labelled text input with error or hint. It is the form layout (see The Form Row Rule): a row with the muted label at the left (`icon` adds a neutral `Glyph` before it) and the value right-aligned; `type="password"` adds the show/hide button inside the row; the hint and error are indented to the label text (past the glyph when `icon` is set); focus fills the row with `--muted`.
- `Glyph`: round icon or "?" mark for a category, an account or a plain icon. Sizes `chip`, `lead`, `hero`; tone from `data-tone`.
- `Group`: the card of stacked `Row`s (`<ul role="list">`); `outlineErrors` outlines a bad row in drawers. With a `head` snippet the root is a `<section aria-labelledby>` with the head (a `SectionLabel` plus its links, or a `StackedBar`) above the list.
- `Header`: top bar (see PageHeader below for the back and title rules). Variants `page` (back or close, title, action), `home` (Inicio: green `--primary` avatar with on-primary initials at the left, greeting title at 15px bold with the date under it, alerts bell with a `--link` dot and no count), `tab` (Movimientos: the title and the alerts bell with a dot, no avatar) and `sheet`; tone `default` or `primary`. `back={{ previous: true }}` (Cuentas) is a `es.ui.back` circle that returns to the previous stack entry, or to Inicio when there is none (`backOrUp` in `nav-stack.svelte.ts`).
- `Meter`: native `<meter>` fill, 0 to 100, tinted by tone. `shape="ring"` draws it as an SVG circle (`pathLength="100"`) of `--size-control`, used by the Pagos fijos tile.
- `Row`: one list row, as a link, button, submit button or plain block, with glyph (or a `lead` snippet that replaces it, e.g. a `SourceLogo`), status, subtitle, one trailing value, action and footer. The chevron is automatic when the row has an `href` or `onclick`; `readonly` rows (information only) are muted and show no chevron. Pass `chevron={false}` only for rows whose tap selects instead of navigating, e.g. picker options. The title is regular weight. An inactive row is fully muted (glyph, title and value). `danger` paints the title and glyph `--negative`.
- `SearchField`: search capsule with a magnifier.
- `SectionLabel`: uppercase muted section heading with optional aside. It sits about 10px above its list and indented 8px; an eyebrow inside a card has no gap. `action` is a small (28px, `size="sm"`) ghost "+" `CircleButton` inside the label.
- `Segmented`: radio group drawn as a segmented switch; the one component for every choice of 2 to 4 options. Pill options with no wrapper card (no track); the active option is a white (`--segmented-active`) pill with the hairline border and `--shadow-1`, sliding behind the options; inactive text is `--text-muted`, the active one `--segmented-active-text`. `fit` sizes options to their text. The underline style is only for view toggles (the `CurrencyTabs` text variant).
- `Sheet`: bottom drawer. Variants `auto` and `tall`; always a title, centred on one line (ellipsis when too long; a detail drawer's hero never repeats it under the glyph), the X at the top right on the title row, an optional start control at the top left, optional pinned `footer`, nested sheets.
- `StackedBar`: one bar of coloured `segments` (`{ share, tone }`) with the remainder muted; decoration only, the figures are listed next to it (Gastos on Inicio).
- `Status`: small tinted pill. Tones `ok`, `warning`, `bad`, `neutral`.
- `TabBar`: floating glass tab bar with the "Nuevo movimiento" button.
- `Tile`: card with an eyebrow, content and a caption; `align` `start` or `center`. Optional `href` (the root becomes a link; `onclick` applies to that link only, for a drawer opener), `indicator` (`arrow` on the eyebrow line, `chevron` at the end) and `lead` (a snippet that switches to a row layout, e.g. the ring `Meter`).
- `Toggle`: on/off switch; its label is the caller's `Row`.

Shared components built on them (`src/lib/components/`):

- `SourceLogo` (`links/`): the official mark of Mercado Pago, Gmail or Banco Galicia (`source` `mp`, `gmail`, `galicia`; size `lead` or `hero`), the files in `src/lib/assets/brands` used unmodified (the brands' own rules apply; Mercado Pago shows only its handshake symbol, cropped from the official file, on its brand cyan `--brand-mp`) as a decorative `<img alt="">` in a circle on a light ground (`--on-primary`, the near-white token that does not flip in dark), `object-fit: contain`. The name next to it says which source it is.
- `SourceStatus` (`links/`): the state of a source as a coloured dot and a label (`linked`, `ready` in `--positive`; `reconnect` in `--negative`; `unlinked`, `setup` muted). The only place that maps state to tone and label.

- `AmountInput`: the large amount field. `tone` (`income`, `expense`, `neutral`) colours the digits through `data-tone`; it is a 64px capsule with the value centred on a neutral `--surface` background with a 1px `--border` (no tint); only the digits and the caret take the tone, `$` stays muted and tight to the digits, and focus fills the capsule with `--muted` (no ring). Tones: `expense` red, `income` green, `transfer` blue, `neutral`. It is the one component for every hero amount (new movement, savings). `prefix` overrides the currency symbol (`null` shows none) and `inputmode` the keyboard (`decimal` for a percentage, as in the savings drawer).
- `CategoryPicker` (`categories/`): the Categoría row (chip with the category glyph and name) and the tall `Sheet` it opens: a `SearchField`, the categories in `SectionLabel` groups (the movement kind first, then Ambos), a check on the selected one and a last dashed-plus "Nueva categoría" row when `oncreate` is set. Used by the new-movement form, the movement detail and the import review.
- `ConfirmDialog`: `bind:open` opens it from anywhere; without `triggerLabel` it renders no trigger (the Eliminar rows and the red text Eliminar plan button open it).
- `DetailLifecycle`: the bottom of every detail drawer: one `Group` of `Row`s, Movimientos (link, chevron; accounts and categories), Archivar (confirms) or Desarchivar, then Eliminar as the last row of the same group (a `danger` `Row` with a red trash glyph, which confirms). Every row carries a neutral circle glyph: `movements`, `archive` / `archive-restore` (`archiveIcon` / `unarchiveIcon` override them, a rule uses `pause` / `play`) and `trash`. No Listo.
- `FilterBar`: one component for every list: the search capsule plus a Filtros `CircleButton` (`es.ui.filters`, the list-filter icon of decreasing lines) whose `badge` counts the active filters, search excluded.
- `MonthNav`: one component for Reportes and the Categoría drawer (see Navigation).

New tokens (`src/app.css`):

| Token                    | Value                                                  | Use                                 |
| ------------------------ | ------------------------------------------------------ | ----------------------------------- |
| `--tint-glyph`           | 20%                                                    | glyph background                    |
| `--tint-soft`            | 14%                                                    | status and positive pill background |
| `--tint-header`          | 92%                                                    | header background mix               |
| `--tint-glass`           | 62%                                                    | tab bar background mix              |
| `--opacity-dimmed`       | 0.5                                                    | dimmed archived or inactive items   |
| `--size-pill`            | 2rem                                                   | small pill and capsule height       |
| `--size-meter`           | 0.375rem                                               | meter height                        |
| `--size-glyph-icon-chip` | 0.75rem                                                | icon in the chip glyph              |
| `--size-glyph-icon-hero` | 1.75rem                                                | icon in the hero glyph              |
| `--size-sheet`           | 35rem                                                  | sheet max width                     |
| `--size-sheet-auto`      | 85dvh                                                  | auto sheet max height               |
| `--size-sheet-tall`      | 92dvh                                                  | tall sheet height                   |
| `--size-empty-fill`      | 60dvh                                                  | Inicio empty state min height       |
| `--hero-advance`         | 0.59                                                   | hero amount fit factor              |
| `--tracking-label`       | 0.06em                                                 | section label letter spacing        |
| `--backdrop-header`      | blur(16px)                                             | header backdrop                     |
| `--backdrop-glass`       | blur(20px) saturate(180%)                              | tab bar backdrop                    |
| `--shadow-glass`         | inset hairlines and a soft drop shadow, light and dark | tab bar                             |

### Buttons

- **Source:** the generated shadcn-svelte `Button` (`#lib/components/ui/button`), used with its stock styling. It renders an `<a>` when given an `href`, otherwise a `<button>` (type `button` unless set).
- **Shape (default size):** full pill (999px), 50px tall, 1.25rem horizontal padding, 15px weight-600 label (ghost and link stay 500), inline-flex. Full width is `class="w-full"`. Field-like triggers (the option picker field, day-of-month cells, the Filtros trigger) override it back to a 2.75rem control.
- **`default`:** Primary fill, on-primary text; hover fills primary at 80%. Used for the main action.
- **Rules:** four roles. Primary is the filled green `default`. Secondary is the transparent outline `outline`. Destructive primary is the filled red `danger` (confirm dialogs). Destructive secondary at the bottom of a page (Eliminar plan) is a red text button without border (`destructive`); inside detail drawers Eliminar is a `danger` `Row` of the lifecycle group instead.
- **`outline`:** Transparent fill, 1px `border` (#E3DBCB), ink text; hover fills `muted`. Used for secondary actions (Limpiar, Cancelar, Ver movimientos, Archivar, filter trigger).
- **`destructive`:** Red text (`negative`, #C4140C) on a transparent fill with no border; hover fills `muted`. The delete trigger at the bottom of a page or drawer (Eliminar, Eliminar límite, Desvincular).
- **`danger`:** Solid `negative` fill with light text (`destructive-foreground`). Only the confirm button of a delete alertdialog (`AlertDialog.Action` maps `variant="destructive"` to it) and the "Darme de baja" submit of its drawer.
- **`link`:** Primary text, never underlined; inline actions such as "Quitar" and "Usar sugeridos" (destructive ones add `text-destructive`).
- **States:** Disabled is 0.5 opacity and non-interactive. Focus-visible is a 3px ring (`ring-ring/50`) with a ring-coloured border. Active (not disabled) nudges down 1px and takes the variant's hover fill, so a tap shows a press on touch screens.

### Cards / Containers

- **Source:** the generated shadcn-svelte `Card` (`#lib/components/ui/card`) with stock styling: `Card.Root` plus `Card.Content` (and `Header`/`Title` where a heading is part of the card).
- **Corner Style:** 1.25rem (`rounded-(--radius-card)`).
- **Background:** `card` (surface) with a 1px `--card-edge` ring and `--shadow-1`.
- **List container:** `ListCard` (`Item.Group` with the card edge, radius and shadow) holding `ListRow`s; the one way to group rows.
- **Rows card:** `DetailCard`, the same card as a `<ul>` of `<li>` rows (pickers, `TextRow`, `SwitchRow`) for detail screens and every form (the limit, savings and import review forms). A row with an error (`class:bad`) gets a 3px `--negative` left bar, or a full 1.5px `--negative` outline with `outlineErrors` (the new-movement and new-rule drawers). Forms never write their own card CSS.
- **Internal Padding:** 1.25rem (`--card-spacing`) vertically on the root and horizontally on `Card.Content`. Cards that lay out their own sections use `Card.Root` with `class="gap-0 overflow-hidden py-0"` and no `Card.Content`.

### Inputs / Fields

- **App forms:** One `Group` of rows (see The Form Row Rule): typed fields are `Field` (muted label at the left, value right-aligned, `type="password"` adds the show/hide button), choices are `Picker` rows, switches are `SwitchRow`; the amount in the money forms is the `AmountInput` hero. `InputGroup` is kept for the FilterBar search (search icon addon, `aria-label`) and `NativeSelect` for native selects. Errors and hints sit under the row, indented to the label text (`role="alert"`, linked by `aria-describedby`, entering with `in:appear`). Filter checkboxes are the generated shadcn `Checkbox` next to a `Field.Label for=` in a horizontal `Field.Field`. Checkboxes, switches and radios are Bits UI buttons and need JavaScript; pickers fall back to native inputs (see Pickers).
- **Auth page (`AuthPage`):** Every signed-out screen (Ingresar, Crear cuenta, Recuperar contraseña, Nueva contraseña, Enlace vencido, Revisá tu email) sits on the page surface with no coloured header, no card and no backdrop: a `--auth-width` (25rem) column with safe-area padding on all sides, full height (`100dvh`), the content block (header plus children, `space-4` gap) centred vertically. On screens other than Ingresar / Crear cuenta a round `CircleButton` (chevron-left, labelled `es.ui.back`) sits alone on the top row at the left, outside the centred block. The header is centred: an optional `--size-hero` `Glyph` (neutral tone) from `icon`, the level-1 title (`--font-size-title`, 22px, 700, balanced) and one muted description line (`--text-muted`, `b` at 600 in `--text`, `overflow-wrap: anywhere`). On Ingresar / Crear cuenta there is no title: the centred wordmark is the level-1 heading, followed by `AuthTabs`. Status screens are `AuthPage` with `icon`, `title` and `description`, never `EmptyState`. `LinkExpired` is the expired-link screen of `/reset-password` and `/verify-email`: back to login, clock icon, "Enlace vencido", the description, then its children (the primary "Pedir otro", a link on reset and the resend form on verify) and an outline "Ir a Ingresar". `CheckEmail` ("Revisá tu email", mail icon, the address in bold and the link lifetime) has two buttons for both kinds: a primary "Ir a Ingresar" link, then an outline "Reenviar" with its countdown, and a `role="status"` line once resent. The full-width submit sits right under the fields (no pinned bar); `AuthForm` takes an optional `error` that renders one `--negative` `role="alert"` line (`--font-size-sm`, `in:appear`) right before the submit, and dims to 0.55 while busy (`--dur-fast` fade). The "Contraseña actualizada." note is an `ok` `Status`. All screen copy, and the auth emails' subject, text and html, live in `es.auth` and `es.emails`.
- **Auth forms:** One `Group` of base `Field` rows (each in an `<li>`, no icons; the muted label at the left, the value at the right, `Field` error and hint lines under the row; the password field has the visibility toggle), submitted by `AuthForm` (a full-width base `Button type="submit"`); the Google button is a full-width `outline` `Button`. No `ui/` parts are imported by the auth screens.

### Segmented Control

One shared component (`Segmented`), pill options with no wrapper card: no track, no padding, a `space-1` gap, on the page or card surface. It is built on the generated shadcn `RadioGroup` (`RadioGroup.Root` + `RadioGroup.Item` inside a `Label`) and used for every 2 to 4 option choice: the theme, type and currency filters, the new-movement type. Options are at least 2.25rem tall, 0.8125rem, weight 500, `text-muted`; the selected option is a white pill (`--segmented-active`: `--surface` in light, near-white in dark) with a 1px `border`, `--shadow-1` and `--segmented-active-text` (`--text` in light, near-black in dark). The underline style is only for view toggles (the `CurrencyTabs` text variant, which stays). Once hydrated the pill is one thumb behind the options that slides to the new choice (`translateX`, `--dur-base` on `--ease-drawer`; it snaps with reduced motion); before hydration the checked option paints its own pill. The `RadioGroup.Item` is an invisible button covering the whole option, so the hit area is the option; focus-visible draws the stock 3px ring on the option. Requires JavaScript (a form `name` renders a hidden input that posts the value).

### Page Header, Rows and Lists

- **PageHeader:** The sticky top bar of every app screen (prop `tone`: `default`, or `primary`: a solid `--primary` bar with `--on-primary` eyebrow, a bell with a 35% on-primary border and 8% fill (keeps the glyph at 4.5:1), an on-primary badge with primary text): a row `[back] [eyebrow + h1] [bell] [avatar]`. Props `title`, optional `eyebrow` (defaults to today's date in Buenos Aires, es-AR, from the `(app)` layout load) and optional `back` (`{ href, label, text }`: a ghost `Button` link on its own row above the title, 44px tall, a 22px chevron-left then `text`, the parent screen's name ("‹ Inicio", "‹ Perfil", "‹ Cuentas", "‹ Categorías", "‹ Plan"), 15px/500 ink; `label` is its accessible name ("Volver a …", which contains `text`). A subpage (one with a back) shows its title inline on that row at 15px; only the big 1.75rem title belongs to the tab screens, with `action` at its right). `close` is a ghost icon `Button` with an X beside a one-line 0.9375rem title (forms). The h1 is 1.75rem, 500, line-height 1.2 under a muted 0.8125rem eyebrow; it wraps and is never truncated, and the bell and avatar links stay fixed 2.75rem (the title wraps below them at large text). The bell is a 2.75rem `--surface` square with a hairline border and `--radius`, linking to `/notifications` (2px primary ring on that page); its badge is a stock `Badge` with the alert count as text (capped at "9+") straddling its top-right corner, and is `aria-hidden` because the link's label already says "Avisos: N" (plain "Avisos" at zero). The bar is sticky only on viewports at least 40em tall (see Layout), uses `--bg` at 92% with a 12px backdrop blur, `space-4` top and `space-3` bottom padding, and a transparent bottom hairline that turns `--border` once the page scrolls (CSS scroll-driven animation inside `@supports (animation-timeline: scroll())`, no JS). The avatar is a stock `Avatar` (`Avatar.Fallback` with the user's initials) inside a 2.75rem link to Profile (`aria-label="Perfil"`, 2px primary ring on the current page); it is hidden when the layout data is missing (error page). Back rules: bottom-nav tabs have none; every other screen links up to a fixed parent; New movement returns to the in-app screen it was opened from (fallback Inicio).
- **Secondary link row:** "Ver movimientos" on account and category detail is the last row of the details card: a `ListRow` with a trailing chevron-right under a hairline top border, not an underlined text link.
- **SwitchRow:** A horizontal `Field.Field` (min 3.5rem, `px-4`) with the `Field.Label` filling the row and the stock shadcn `Switch` (Bits UI) at its end; posts `name=value` (default `on`) when on. Sits as an `<li>` in a fields card ("Repetir cada mes") or alone in a `Card` ("Usar este plan todos los meses").
- **FormActions:** The bottom bar of every form: Cancelar (outline) and the primary action (submit, `submitHref` link or a `primary` snippet) side by side at 50/50, 50px tall, pinned to the viewport bottom unless `sticky` is false.
- **ActionLink:** The primary-colour link with no underline for text section links ("Ver todos", "Ver reportes"), 0.8125rem weight 500, 2.75rem tall; `label` is required. It sits at the right of a `SectionLabel` (`aside`). Add actions use `SectionLabel`'s `action` (small ghost "+"), not ActionLink.
- **Detail tone:** Amounts never show a visible "+" or "-"; colour carries the direction: income `positive`, outcome `negative`, transfer `transfer`. Category net is shown as a cash flow (spend `negative`, net income `positive`).
- **Destructive cue:** The delete trigger at the bottom of a page ("Eliminar plan") is a red text button without border (`destructive` variant), and in a detail drawer ("Eliminar") the red-trash `danger` `Row` closing the lifecycle group; only the alertdialog's confirm button is solid `negative` (`danger`). Other actions stay neutral.
- **Confirm dialog (`ConfirmDialog`, stock `AlertDialog`):** 20px radius, 22px/20px/18px padding, a 20px/600 title and a 15px muted body, left-aligned, then two equal 50px pills side by side: Cancelar (`outline`) and the confirm (`danger` for deletes).
- **List day headings:** Movimientos has no month headings. Each day is one section: a `SectionLabel` (`h2`) with the day, "Hoy", "Ayer", then the short weekday and day ("Lunes 26") for the current month and the long form ("Lunes 26 de enero", with the year when it is not the current one) for older months. The day net sits right-aligned in the label (`.day-total`, "Total del día" for screen readers): one toned `Amount` per currency with a non-zero net (income minus outcome, transfers excluded) joined by " · "; a day whose net is zero in every currency shows one neutral 0. The rows are one `Group`. With filters active a plain muted "N movimientos" line precedes the list. A cross-currency transfer row shows one trailing value (the origin amount); the destination amount appears only in the movement's En destino row.
- **CurrencyTabs:** `ARS | USD` `SegmentedControl` in a form posting to `/currency` (cookie `currency`); a failure shows a `role="alert"` line under it, and focus returns to the checked radio after switching.
- **Money:** An amount with the decimals dimmed for USD only (ARS has no decimal part; neutral amounts take `text-muted`, never an opacity dim, so they keep 4.5:1 even inside a muted parent; coloured decimals stay full), `tabular-nums`, the number breaks only after the symbol gap and at thousands separators (`<wbr>` after each `.`), never inside a digit group; no visible sign: `tone` colours it. `stock` (default; balances, totals) is the text colour, negative when below zero. `flow` (movements) follows `direction`: `income` positive, `outcome` negative, `transfer` the `transfer` blue; without `direction` it follows the sign. Zero is always the text colour. A visually hidden "-"/"+" keeps the direction for screen readers. Font size and weight come from the parent. The symbol is wrapped in a `.sym` span (text unchanged for screen readers); `HeroAmount` takes the same `tone`/`direction` and raises it to half size (`0.5em`, `vertical-align: 0.8em`), `AmountInput` excepted.
- **DetailHero:** The amount card of the recurring-rule, account and category detail pages: a `Card` with a centered `HeroAmount` and a muted label below (type, "Saldo"), no icon. A `top` snippet holds a month nav (category) and `children` replaces the amount (empty or multi-currency states). The account hero is `stock`; the others are `flow`.
- **Movement detail drawer (`MovementDetail`):** Detail and edit are one screen, a bottom drawer over the list (shallow route; the full `/movements/[id]` page renders the same component). At the top, centered: the hero `Glyph` (the category, or the transfer glyph) and the amount large (the description is the sheet title) (`Amount` tone by type, no sign) as `InlineText`: tap to edit, Enter or blur saves, Escape cancels. Below, one `Group` of rows (Descripción, Categoría through `CategoryPicker`, Cuenta, Fecha, Pago fijo; transfers: Descripción, Desde, Hacia, En destino, Cotización) whose pickers stack as nested drawers, then a red text Eliminar button below the group (always confirms, never undoable). There is no Listo and no Tipo row: the type is fixed once the movement exists. Every change saves on its own (`autosave`) with a "Cambio guardado." toast and Deshacer; a rejected change shows the server message under the row and keeps the old value. A Hacia or account change that needs a Cotización stays staged and opens that field.
- **Inline-edit primitives:** `InlineText` (value as a tap-to-edit button labelled "Label: value", input labelled "Label", error below; `amount` groups thousands while typing, as `Field` does) and `autosave`/`submitAction` (`src/lib/autosave.ts`) are reusable by other screens.
- **ListRow / ListCard:** One row component for every list. `ListRow` is a `listitem` wrapping a stock `Item.Root` (link via `href`, `submit` button or plain block) with: an optional `lead` (`IconBadge`, a 2.25rem (36px) 10px-radius square with an 18px glyph, icon or letter, neutral when no colour); line 1 `Item.Title` (truncated) with the `value` (`.row-amount`, display font, top-aligned, right) beside it; line 2 `Item.Description` with a `StatusPill`, then `.row-meta` (truncating) and `metaEnd`; an optional full-width `footer` (a `Meter`, or on Avisos the alert's whole message, indented under the title); an optional `action` (the row's own controls, a column at its right end: the amount over a `RowPill`, or two `RowPill`s); with `href` and `action` the title becomes the link, stretched over the row (focus ring on the row, muted fill while pressed), so the controls sit above it; `stacked` puts the `StatusPill` alone on line 2 and the meta on line 3 (rows whose pill carries a long label, such as an import's "{categoría} · sugerido"); a `StatusPill` never grows past its row and truncates its label; `chevron` for navigation rows; `dimmed` mutes the lead, title and value (archived accounts and categories, inactive rules); archived accounts and categories also carry a neutral "Archivada" `StatusPill`. The status pill never sits on line 1, so it cannot overlap an amount. `MovementRow` is a `ListRow`: lead is the category icon (or the description initial) in the category colour, neutral without a category, and a transfer uses the `transfer` colour on the glyph only (`IconBadge glyph`, neutral tile); with a `date`, line 2 is the date in meta and the account (or "Origen → Destino" for a transfer) end-aligned in `metaEnd`, without it the account or transfer pair is the meta; a neutral `StatusPill` with the category name sits before the meta (not on transfers); `Money tone="flow"`; an optional `secondary` amount (a cross-currency transfer's destination amount) renders in 12px muted under the amount.
- **Meter:** A 0.375rem track (`muted`) with a fill in a swatch colour; with a `label` it is `role="meter"` with `aria-valuetext` (limits). Used by plan limits (toned `warning` when going fast, `expense` when over, else the category colour).
- **StatusPill:** A `Badge` with a 14% tint of the tone colour as fill and the tone colour as text: `ok` (positive, check), `warning` (amber, clock), `bad` (negative, alert circle), `neutral` (muted fill, muted text, no icon). Tone maps live in `#lib/plan` (`PLAN_TONE`); the label is always text.
- **SectionHeader / CardEyebrow:** `SectionHeader` (`.section-head`) is a flex row: the heading (h2, or h3 with `level={3}`; `variant="group"` is always an h2) at 0.8125rem/600 in `text-muted` (#6B6257), with an optional `aside` at the right of the same line: a group total (0.8125rem/600 ink) or a `SectionLabel` `action` (a small ghost "+" `CircleButton`). An `action` goes on its own line. Inicio's section heads use the same type with a 0.875rem gap below (its own `.section-head`, kept: `SectionHeader`'s 0.25rem gap and one-line ellipsis would change it). `CardEyebrow` is the single small uppercase muted label (0.75rem, 600, 0.06em tracking) used above figures and groups.
- **Currency pills:** `CurrencyTabs variant="pills" tone="primary"` (Plan has no currency switch): "Pesos" and "Dólares" toggle buttons (`aria-pressed`), a 2rem pill (active: `--on-primary` fill with `--primary` text; inactive: `--on-primary` text with a 45% on-primary inset ring; focus outline `--on-primary`) inside a 2.75rem button. Tap only; it posts to `/currency` and swaps in place. `variant="text"` (Inicio, Reportes) is two text submit buttons, "ARS" and "USD", with `aria-pressed`; the active one is underlined in `--primary`.
- **Pending capsule (Inicio):** Shown only when imports are pending: a capsule link to `/imports` with a `--link` dot, "N movimientos pendientes" and a chevron. It replaces the old Mercado Pago pill.
- **Mercado Pago / Gmail (`OAuthLinkPage`):** A header back to Vinculaciones, then a centred intro: the `SourceLogo` in a hero circle, the name and, unlinked, a muted tagline; linked, the connection detail (Gmail: the address) and a `SourceStatus` ("Conectado" or "Reconectar"). The body holds the settings (Mercado Pago: a `Group` with the "Entra en" `OptionPicker` row; Gmail: a `Group` of card rows with the kind as the muted value). At the bottom, in flow: a full-width "Vincular" (or "Reconectar") button with one muted note (Gmail: the Google "no verificó esta app" line), and an outline red "Desvincular" that opens the confirm dialog with its revoke note. A failed connection shows one `--negative` alert line. "Importar desde" lives on Vinculaciones.
- **Pendientes (`/imports`):** Titled "Pendientes", with a `refresh` `CircleButton` ("Sincronizar") in the header `action` (hidden while a reconnect is needed or nothing is linked) and one quiet muted `role="status"` line (last sync or "Sincronizando…"; `--negative` on error, with a "Reconectar" link when the connection must be redone). Order: "Tarjetas por definir" rows (`warning` card glyph, "Visa ••4821", a trailing warning "Elegir" and a chevron), "No está en el resumen" (a `SectionLabel`, then rows with the expense `Amount`, the date, and "Descartar" / "Dejar" `CircleButton` submits), the items grouped by day under `SectionLabel`s, a quiet "N aprobados solos" link to `/imports/auto`, then the full-width "Aprobar N sugeridos" with its confirm. An `ImportRow` is a `Row`: the category glyph of the suggestion (a transfer glyph, or an amber "?" when there is none), the title, a subtitle that is the suggestion name, or the source and cuotas when there is none, and the `Amount`; a suggested item has a `primary` "Aprobar" ✓ `CircleButton` (it keeps the Deshacer toast), the others a › "Revisar" circle that is `aria-hidden` (the row link is the control). There is no status pill. Empty: `EmptyState`.
- **Aprobados solos (`/imports/auto`):** Back "Volver a Pendientes", no explanatory paragraph; rows with the category glyph (transfer glyph when none), "categoría · fecha", the `Amount` and a ↶ `CircleButton` labelled "Deshacer {título}".
- **Revisar (`ImportItemDrawer`, `/imports/[id]` shallow route):** The dialog is named "Revisar movimiento" but shows no visible title. The header `action` is a `danger` trash `CircleButton` that opens the discard `ConfirmDialog`. The body is a centred hero `Amount` (income or expense tone), a muted "fecha · descripción original" line and the cuotas line when there is one, then the type `Segmented`, the `Group` of fields and, in its own `Group`, a "Recordar para {comercio}" `Row` with a `Toggle` (posts `on`), and one full-width "Aprobar" `Button`.
- **Profile:** A back circle, then the identity (initials in a hero `--primary` circle, name and email) and three `section`s, each a `SectionLabel` over a `Group`: DATOS (Cuentas and Categorías with their counts, Vinculaciones with a link glyph, all with a chevron), CUENTA (Nombre, an `InlineText` autosaved with Deshacer, no chevron; Contraseña, which opens the shallow-route password drawer) and APARIENCIA (the full-width theme `Segmented`, saved on pick). A last unlabelled `Group` holds "Cerrar sesión" and a red "Darme de baja" row (trash glyph, no chevron) that opens the shallow-route `DeleteAccountDrawer`: a centred red trash `Glyph`, one line saying everything is erased and cannot be undone, the password field and a solid red "Darme de baja" submit (no Cancelar, no list of what is erased). The password drawer has Actual / Nueva `Field` rows with the reveal button, a muted "Mínimo 8 caracteres" hint under the Nueva row (no period) and Guardar only. Vinculaciones is one `Group` of source rows (`SourceLogo` lead, name, `SourceStatus`, chevron) and, when applicable, an "Importar desde" group. Banco Galicia (`/profile/galicia`) has a centred intro with its logo, the Pesos / Dólares picker rows and a dashed "Elegir PDF" zone over a full-width "Subir resumen" button; the Gmail card page has a Crédito / Débito `Segmented` and a Pesos / Dólares picker group.
- **Reportes charts:** The 6-month income and outcome bars are `aria-hidden` CSS (`MonthBar`'s `--h` CSS prop keeps them correct before hydration); their text equivalent is the per-month link `aria-label` ("{mes}: ingresos X, gastos Y"). Income bar `--positive`, outcome bar `--negative` (income always left, outcome right, so colour is not the only cue); past months are dimmed and the selected one is full opacity with a bold label and `aria-current="true"`; there is no legend. "Por categoría" is a `Group` whose head is a `SectionLabel`, then a `StackedBar` in the category colours (share = percent / 100) and one `Row` per category: `Glyph` lead, name, the percentage and the `Amount`. The bar row bleeds to the card edges so each month link is at least 2.75rem wide at 320px.
- **Pace chart (`PaceChart`, Inicio Disponible):** 5.5rem tall, in plan pesos whatever the tab. An `aria-hidden` SVG (`viewBox="0 0 300 88"`, `preserveAspectRatio="none"`, `vector-effect="non-scaling-stroke"`, 8 units of top margin over the larger of budget and spending): the ideal pace is a dotted `--border-strong` line (1.5 wide, `stroke-dasharray="1 5"`, round caps) from 0 to the budget at month end; spending is a 2-wide `--pace` line up to today with a 12% `--pace` area under it. `--pace` is scoped to the chart and set by the `tone` prop: `ok` is `--link`, `warning` is `--warning`, `bad` is `--negative`. Today is a 0.75rem HTML dot (`--pace` fill, 3px `--surface` border, 1.5px `--pace` outline, no shadow) placed in %. No animation. The text equivalent is a visually hidden paragraph (`es.home.paceSummary`): "Gastaste X de Y al día N de M; el ritmo ideal a hoy es Z."; there is no pace pill.
- **Plan rule row (`/plan`):** A `ListRow` in a `ListCard`, a link to the rule detail (where the rule is edited): letter lead, description, `Money` value, a no status pill: the subtitle is the status text, "Pagado · día N" / "Cobrado · día N" in the income tone once paid, "Día N · account" while pending, and the reason for an inactive rule (the row is `dimmed`). Status is always text, never colour alone.

### Empty State

`EmptyState` (`#lib/components/EmptyState.svelte`, on shadcn `Empty`) is the one empty state of every list and screen (Inicio, Cuentas, Categorías, Movimientos, Importaciones, Plan, Reportes, Avisos, the new-movement sheet, the error page): an `icon` in a `--size-hero` circle on `--muted` over a muted `description`, centered, entering with `in:appear`; its children (the action `Button`, e.g. "Crear cuenta", "Limpiar filtros") sit centered below the text. Pages never compose `Empty.*` parts themselves. Signed-out status screens are `AuthPage` instead (see Auth page).

### Icon and Wordmark

- **Icon:** Inline SVG, 24px by default, 24-unit viewBox, `currentColor` 1.75 stroke with round caps and joins, `aria-hidden`. Names: home, accounts, plus, movements, categories, profile, plan, chart, search, chevron-left, chevron-right, transfer, lock, tag, plus the category icons (tag, cart, food, transport, car, health, education, entertainment, gift, travel, services, clothing, pets, salary) and the account icons (bank, wallet, cash, card, piggy-bank, dollar, coins, safe, briefcase, phone).
- **Wordmark:** A rounded-square ledger mark (two horizontal strokes) plus "Gastar" (from `es`) in title type. Mark fill is primary and strokes are on-primary, so it flips in dark; the "Gastar" text is `--text` (primary on near-black was too faint in dark).

### Presentation: Sheet or Page

Every screen is one of four presentations, chosen by what the task is, never per screen:

- **Sheet:** Any short task that returns you where you were: create, edit or view-and-edit an entity (movement, account, category, fixed payment, limit), pick, filter. A `FormScreen` drawer opened by shallow routing (`openShallow`, a key in `(app)/drawers.ts`): the URL stays the screen below. It closes with the X, a swipe down, Cancelar or Guardar, and a form saves through one path (`closeAfterSave`: refresh, close, toast). A sheet route that also exists as a page is only the deep-link and refresh fallback of the same sheet: the page renders the same component.
- **Page (push):** Navigation hierarchy only: the tabs, lists (Cuentas, Categorías), Perfil and its settings, reports. A child page goes back with its `‹ Parent` header link and the edge swipe; Ver movimientos from a sheet closes the sheet, then pushes the list.
- **Nested sheet:** Only for a sub-task that feeds the parent form (a picker, "Nueva categoría" from a movement, "Nueva cuenta" from the new-movement sheet), at most two levels. Nesting is derived: a `BottomDrawer` rendered inside another one stacks over it (vaul `NestedRoot`) without a prop; a sub-task form is a `FormScreen` with `bind:open` and an `onclose` that clears it.
- **Confirmations:** Always `ConfirmDialog` (archive, deactivate, delete, discard), never a hand-built `AlertDialog`.

### Bottom Drawer

A modal bottom drawer (`BottomDrawer`) composed of the generated shadcn-svelte `Drawer` (vaul-svelte) parts: popover fill, 22px top radius, centred up to 35rem, stock overlay. A centred grabber sits on top (40x5px, 3px radius, `--border-strong`, 8px above and 6px below), and a quiet X close button (`Drawer.Close`, ghost icon `Button`, 44px, 20px muted X, `aria-label="Cerrar"`) sits at the top right, on the title row. `Drawer.Title` is a 20px/600 heading (inline padding 20px) that names the dialog; the title is always shown, with an optional start control at the top left of the same row. The content hugs its height (no fixed height, capped at 85dvh with the body scrolling inside) and the body's bottom padding includes `env(safe-area-inset-bottom)`. No line separates the body from any actions. The X, dragging down, tapping the scrim or pressing Escape closes it, and focus returns to the opener.

### Pickers

Every picker is one shell, `Picker` (`#lib/components/pickers/Picker.svelte`): a 3.5rem `ghost` row (label left, value or muted placeholder right, chevron) that opens a Bottom Drawer titled with the label, with the drawer's X, scrim, swipe and Escape to close. Inside a drawer the sheet stacks over it (derived from context, no prop). The body is the picker's own: `OptionPicker` and the date shortcuts a list (`OptionList`), `DatePicker` a month calendar (with Hoy / Ayer / Otra fecha shortcuts when `presets`), `DateRangePicker` the Este mes / Mes pasado / Últimos 30 días / Personalizado list then a range calendar, `DayOfMonthPicker` the day grid, `MultiPicker` toggle rows. Single-choice pickers commit through the shell's `pick`: set the value, close the sheet, dispatch a bubbling `change` from the hidden input (so a filter form sees it), focus the row again; `MultiPicker` keeps its sheet open while toggling. Without JavaScript each falls back to native inputs (radios, `type=date`, a number). A detail screen's "Se usa para" (`CategoryKindRow`) opens the same `OptionList` sheet from a `DetailRow`, with blocked kinds disabled.

Each list row (`OptionList`) is a stock `Item` button in one bordered card: `Item.Media` with the icon badge, `Item.Title` (the name) and an optional `Item.Description` (such as " · Archivada"); the selected row (`aria-pressed`) shows a trailing check in `Item.Actions`. Hover fills the row `muted`; focus-visible is the stock 3px ring. Arrow Up/Down move focus between rows (wrapping), Home/End jump to the first/last. A disabled row is dimmed. Without JavaScript `OptionPicker` rows render inline as a plain radio group.

`MultiPicker` is a `Picker` row (value: "Todas", the one name, or "N cuentas" / "N categorías") whose sheet is a list of toggle rows (`Item` buttons, `aria-pressed`, icon badge, name, optional right-hand meta such as the account currency). The check sits left of the right-hand meta and only on selected rows; toggling keeps the list open, Escape or a swipe closes it.

### Filters

- **FilterBar:** One component. The search capsule and a Filtros `CircleButton` (the list-filter icon of decreasing lines, `es.ui.filters` as its accessible name) in one row; a count `badge` on the circle shows the applied non-default filters (`active`, search excluded). `onfilters` opens the page's filter sheet; the bar renders none of its own. Cuentas, Categorías and Movimientos share it.
- **FilterDrawer:** The one "Filtros" sheet of every list (a `bare` `BottomDrawer`): the filters scroll above pinned outline "Limpiar" (back to the defaults, still staged; the search term stays) and primary "Ver N …" (`count` and a singular/plural `noun`; "Ver movimientos" while `count` is null), which closes the sheet and replaces the URL with the staged `href`. Nothing navigates while it is open. Each list only configures it: `ListFilterDrawer` (Cuentas and Categorías: Tipo, Moneda, "Mostrar archivadas"; counted client-side) and `MovementFiltersDrawer` (below).
- **Movements filters (`MovementFiltersDrawer`, a `FilterDrawer`):** Moneda (Ambas / Pesos / Dólares) and Tipo (Todos / Gastos / Ingresos / Transf.) segmented controls, then one card of rows: Fechas (`DateRangePicker`, stacked; the value reads "Todas", a range or the preset label such as "Este mes"), Cuenta and Categoría (`MultiPicker`). N in "Ver N movimientos" is the server count for the staged filters (debounced); Limpiar also resets Fechas to this month. Moneda is disabled while any account is staged (the accounts decide it; mixed currencies read "Ambas"). There are no removable filter chips.

### Icon and Color Drawer

`IconColorDrawer` ("Ícono y color") is the one picker for account and category icon and color. It is not a `Picker`: it opens from the glyph (`GlyphRow`, `GlyphNameHead`) and stages a two-part choice behind Listo, in a Bottom Drawer that stacks when opened inside one: a large `IconBadge` preview, the icon grid (6 per row, rounded-square `IconBadge` cells) and the sixteen swatches (8 per row, 36px circles in 44px cells, each radio labelled with its Spanish name; the checked colour shows a ring, 2px surface gap then 2px in the swatch colour; focus-visible a 2px ring-coloured outline). The choice is staged; Listo hands it to the caller (detail screens autosave it with Deshacer, the new-account and new-category drawers keep it in the form) and Cancelar discards it. Requires JavaScript.

### Drawer Stack and New Movement

A picker or sub-task opened inside a drawer stacks over it (see Presentation): the one below stays put, a tap picks and closes, no confirm. `OptionPicker` takes an `extra` last row (e.g. "Nueva cuenta") and optional item `balance`/`currency` shown at the row end. `BottomDrawer` always shows its title and also takes `bare` (no padded wrapper, so the content pins its own actions). The "Nuevo movimiento" drawer (opened from the Nav FAB by shallow routing: URL unchanged, back closes it) is the first user: a type `Segmented`, the 64px `AmountInput` capsule tinted by type (`expense`, `income`, neutral for a transfer; it takes focus when the drawer opens), a description capsule, one `Group` (Categoría first, Cuenta or Desde / Hacia, Fecha, and a Repetir `Toggle` row) and one full-width Guardar pinned below the scrolling fields, with no Cancelar (`FormShell cancel={false}`). A row with a missing value gets a full `--negative` border plus one line of the server's message; it clears when the row gets a value.

**Create in place (#508):** a missing category or account is created without leaving the form. "Nueva categoría" (the last row of the `CategoryPicker`) and "Nueva cuenta" (the last row of the account picker, or its empty state) open the matching form as a nested drawer over the open one (`NewCategoryScreen` / `FormScreen` with `AccountForm`, both `bind:open`). On save the new item is appended to the form's local list and selected (`oncreated`; `AccountForm`'s `onsaved(id, account)` takes the id from the `/accounts/<id>` redirect), and nothing is refreshed while the parent form is open, so everything typed there stays. The new-movement form, the import review (`ImportItemForm`) and the fixed-payment form (`RecurringForm`) use it; the limit and rate forms do not.

### Undo Toast and Highlight

`undoToast(message, undo)` (`src/lib/undo-toast.ts`) is the success toast with the single action "Deshacer" (5 s); `undoMovementSaved(id, ruleId)` wires it to the existing delete actions. A freshly saved movement is flagged by `highlightMovement(id)` (`src/lib/highlight.svelte.ts`) for 1.5 s: `MovementRow` holds a 14% primary tint (an overlay behind the row) and sets `data-highlighted="true"`, then the tint fades out over 1.2s (an opacity transition, also under reduced motion).

### Navigation

- **Style (`TabBar`):** A floating bar fixed above the home indicator (`--tabbar-bottom`, `space-4` from the sides, in the content column): a 4rem glass pill (`--card` at 62% with a 20px blur and saturation, a light inset edge and a soft drop; solid `--card` with reduced transparency or without backdrop-filter support) holding the four tabs (Inicio, Movimientos, Plan, Reportes), and the FAB beside it on the right. Each tab is an icon only (no visible label; the Spanish name is its `aria-label` and `title`), muted by default, at least 2.75rem tall. It shows only on the four tab screens and stays put during page transitions.
- **Item states:** `aria-current='page'` gives the tab a `muted` pill and turns its icon primary. Press scales to 0.96.
- **Pull-to-refresh:** In the installed iOS app (no native one there; Android and browser tabs keep their own) pulling down at the top of a tab screen reloads its data, with the indicator below the header (see Motion).
- **Top bar:** See PageHeader above.
- **Month stepper (`MonthNav`):** One component, a compact pill "‹ Mes ›" (surface fill, hairline border): two ghost `CircleButton`s (chevron-left and chevron-right, `aria-label` "Mes anterior"/"Mes siguiente") around the `.month-label`; the label shows the year only outside the current year; on the current month the forward button is `disabled`. Reportes and the Categoría drawer both use it, the drawer's arrows replacing its month in place.
- **Auth tabs (`AuthTabs`):** A pill track (`--radius-pill`, `--muted`) of two links (Ingresar, Crear cuenta, `--tap-target` tall) in a `nav` labelled "Acceso"; the active one is a thumb chip with the `--bg` fill and `--text` colour (as the segmented control), with `aria-current="page"`. Cuentas and Categorías live in Profile, not in the tab bar.

### Plan Summary and Limit Row

The `/plan` summary is a neutral hero "Disponible" (`Amount size="hero"`, tone neutral, with the plan `Status` pill, text always, beside the label) over a two-column grid of `Tile`s: Ingresos (income tone), Pagos fijos (expense), Ahorro (a link that opens the savings drawer), Gastado (expense) and a full-width Dólar tile (the last transfer's rate, or "Sin cotización"). Each section head (Límites, Ingresos fijos, Pagos fijos) carries a `CircleButton` plus that adds to it. A limit row is a `Row` with a `Glyph`, the name, "{gastado} de {límite}" and a `Meter`; the pct text and the meter are toned (`fast` warning, `over` expense), so the state is also readable as text.

### Inicio

`/` has the `home` `Header`. Top to bottom: the pending capsule (see Pending capsule); "Disponible" (a `SectionLabel` with the text `CurrencyTabs` as its aside, the hero `Amount` always in plan pesos, and the `PaceChart` toned by the pace when a plan and a budget exist; without a plan the currency tabs sit alone above a `Tile` "Disponible" with the muted "Sin plan este mes", a link with a chevron to `/plan/setup`); the tile values are 18px (`--font-size-value`) on one line, and the Pagos fijos ring is a lighter green than the tone; a two-column grid of `Tile`s, "Saldo total" (link to `/accounts`, `arrow` indicator) and "Resultado" (the month net, toned); a full-width "Pagos fijos" `Tile` link to `/plan` with the ring `Meter` as `lead` and "$pagado de $total" (only when fixed payments exist; no list of what is due); "Gastos de {mes}" (only with spending: a `Group` with a `head` of `SectionLabel` plus a "Reportes" link and a `StackedBar` in the category colours, then one `Row` per top category that opens its drawer); "Últimos movimientos" (only with movements: a `Group` with a "Ver todos" link and the last 6 `MovementRow`s). The currency switch drives the tiles and both lists, never the Disponible amount. With no account in the selected currency the switch stays and the rest is an `EmptyState` ("accounts" icon); with no account at all only the header and a centred `EmptyState` "Todavía no hay información" (min height `--size-empty-fill`) show. A `MovementRow` shows its category in the subtitle ("Categoría · Cuenta · día"), not as a pill.

### Avisos

`/notifications` is one `Group` of `Row`s, no pills and no sentences: the glyph of the category (or the plan icon), the title, a reference subtitle ("Límite $X", "Gastos sobre lo disponible", "Ahorro y pagos fijos sobre tus ingresos", "Gastando rápido lo disponible"), and at the right either the over-the-limit `Amount` in the expense tone or a warning-tone percentage, then a chevron. Empty: `EmptyState` with a check icon and "Todo en orden".

### Wizard Steps

The plan setup is one form with four sections. With JS a step list (3px top border: `--primary` when done or current) and Siguiente / Atrás show one section at a time and focus its heading; without JS every section shows and one "Guardar plan" submits. Rows are `ListRow`s, a `SwitchRow` in a `Card` or bordered fieldsets; two-field pairs use `auto-fit` columns so they stack at 320px and 200% text.

### Nav FAB

A 4rem primary circle (`--tabbar-height`) with a 24px plus icon, right of the tab pill; it opens the "Nuevo movimiento" sheet. It is the only element with `--shadow-lift`, and press scales it to 0.96.

### Touch

There is no grey WebKit tap flash (`-webkit-tap-highlight-color: transparent` on `html`); presses show through the `:active` styles above instead, which iOS Safari applies because the root layout listens to `touchstart`. Hover styles only apply where a pointer can hover (`@media (hover: hover)`, Tailwind's default for `hover:`), so a tap never leaves a sticky hover. Small controls keep their visual size and get a 44px hit area from an invisible `::after` centred on them (MonthNav arrows, the password eye, switches) or overhanging the segment (segmented controls, each segment at least 44px wide).

### Navigation Progress

A 3px `--primary` bar fixed at the top (`NavProgress`, below the safe area) appears only when a navigation's data takes longer than 150ms: a 40% segment sliding across in 1.1s on the page-transition curve, or a still full-width bar with reduced motion. It is gone before the page transition starts and is never part of its snapshots.

## Enforcement

`pnpm lint` (so CI) fails on these rules, all at error level (`eslint.config.js`, local rules in `eslint-rules/`):

- **`gastar/no-arbitrary-tailwind`**: no `[...]` arbitrary values or properties and no default-palette colours (`bg-red-500`, `text-white`) in `class`/`*Class` attributes, `class:` directives and `cn`/`clsx`/`twMerge`/`tv`/`cva` arguments. `(--token)` shorthand and arbitrary variants (`data-[state=open]:`) are allowed. `src/lib/components/ui/**` (upstream shadcn structure) is exempt from this rule only.
- **`gastar/no-raw-color`**: no hex or `rgb()`/`hsl()`/`oklch()`-style colours in strings, template strings, attributes or `<style>` under `src` (`.ts`, `.js`, `.svelte`). Colours live in `app.css` tokens.
- **`svelte/no-inline-styles`** (`allowTransitions: true`): no `style=` or `style:`. To pass a value to a component's CSS, use a component CSS prop (`<X --ratio={x}>`).
- **`no-restricted-imports`**: routes (`src/routes/**`) never import from `components/ui/`; they use the base components.
- **`gastar/no-literal-text`**: no literal text in Svelte markup, text expressions or the `placeholder`, `title`, `alt`, `label` and `aria-*` text attributes; text comes from `src/lib/copy/es.ts`. Symbols, digits and punctuation pass.

**Exemptions.** Every file under `src` passes every rule (the phase 1 legacy allowlist was deleted in phase 9a). The only scoped exemptions live in `eslint.config.js`, each with a one-line reason: `src/lib/components/ui/**` from `no-arbitrary-tailwind`, and `src/lib/theme.ts` from `no-raw-color` (the theme-color metas take literal colours). Never add `eslint-disable` comments for these rules.

## Do's and Don'ts

### Do:

- **Do** use the theme tokens for every color, radius and spacing value.
- **Do** put `tabular-nums` on every amount; never show "+" or "-": income is `positive` (green), outcome `negative` (red), transfer `transfer` (blue).
- **Do** use the pill for action buttons, `--radius` for fields and `--radius-card` for cards.
- **Do** group lists, sections and form fields into surface cards (`Card`, `ListCard` or `DetailCard`) and pick the lowest elevation token that works; keep `--shadow-lift` for the FAB.
- **Do** keep primary for actions, selection, focus and the focus ring; use `border-strong` on control edges.
- **Do** animate with the motion tokens and `src/lib/motion.ts`, and check every motion under `prefers-reduced-motion`.
- **Do** pick a screen's presentation by the Presentation rule (sheet, page, nested sheet, `ConfirmDialog`), never per screen.

### Don't:

- **Don't** hardcode hex values in components.
- **Don't** underline links; inline text links use `--link` with no underline.
- **Don't** hardcode a `box-shadow` in a component (the tab bar's glass edge is the one exception) or add a shadow outside the elevation scale; don't use heavy black shadows in dark; don't add hover, press and disabled treatments beyond those described in Components (0.9 hover opacity, tints, press scale, 0.5 disabled).
- **Don't** treat these known gaps (documented, not decided) as settled: z-indices are not tokenized, and the tint percentage (8% `color-mix`) and the 0.96 and 0.98 press scales are repeated literals rather than tokens.
