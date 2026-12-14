// The `setup` project: signs each seeded user in once (a login form post) and saves the session, so specs
// start signed in (playwright.config.ts). The login page itself is tested in auth.e2e.ts. Specs that sign out
// or change credentials use their own `newUser`, never these sessions.
import { test as setup } from '@playwright/test';
import {
	ALERTS_B_EMAIL,
	ALERTS_EMAIL,
	CARD_EMAIL,
	GALICIA_EMAIL,
	IMPORT_EMAIL,
	OTHER_EMAIL,
	saveSession,
	SEED_EMAIL
} from './helpers';

setup('sign in every seeded user', async () => {
	for (const email of [
		SEED_EMAIL,
		OTHER_EMAIL,
		IMPORT_EMAIL,
		GALICIA_EMAIL,
		ALERTS_EMAIL,
		ALERTS_B_EMAIL,
		CARD_EMAIL
	])
		await saveSession(email);
});
