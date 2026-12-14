import { expect, test } from '@playwright/test';
import { SEED_EMAIL, SIGNED_OUT, submitLogin } from './helpers';

test.use(SIGNED_OUT);

test('signed-out visit redirects to login', async ({ page }) => {
	await page.goto('/');
	await expect(page).toHaveURL(/\/login$/);
});

test('a wrong password shows an error and creates no session; the right one signs in', async ({
	page
}) => {
	await submitLogin(page, SEED_EMAIL, 'definitely-wrong');
	await expect(page.getByRole('alert')).toBeVisible();
	await expect(page).toHaveURL(/\/login/);
	await page.goto('/');
	await expect(page).toHaveURL(/\/login$/);

	await submitLogin(page, SEED_EMAIL);
	await expect(page).toHaveURL(/\/$/);
});
