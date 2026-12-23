# Testing

Behaviour is covered by integration tests or Playwright E2E (`e2e/`). Unit tests are not kept in the repo. Running the suite locally (database, seed, fake servers, ports) is in [deployment.md](deployment.md#local-development).

## What E2E covers

- Only money, data, auth and cross-user isolation flows. No layout, pixel, viewport, animation, touch-target, colour or copy tests.
- One representative test per error class, and no duplicated assertions across specs. Before adding a test, check the behaviour is not already covered.
- Budget: around 125 tests, and CI E2E under ~5 min.

## Waiting

Never use `waitForTimeout` or `networkidle`. Before a JS-only control after a full page load, use `gotoHydrated(page, url)` or `waitForHydration(page)` from `e2e/helpers.ts`: they wait for the `data-hydrated` marker the root layout sets on `<html>` once it mounts.

## Users and sessions

Specs start signed in as the demo user, from the session the `setup` project saves (`e2e/auth.setup.ts`, `playwright/.auth/`, gitignored).

| Need                                                                | Use                           |
| ------------------------------------------------------------------- | ----------------------------- |
| Another seeded user                                                 | `test.use(signedInAs(email))` |
| No session                                                          | `test.use(SIGNED_OUT)`        |
| A spec that signs out, changes credentials or asserts exact figures | `newUser(key)`, a fresh user  |

Only `auth.e2e.ts`, `google-sign-in.e2e.ts` and `profile.e2e.ts` sign in through the UI (`submitLogin`).

## Fixtures

Insert fixtures with `insert`/`withDb`, and keep the UI or action for the flow under test.
