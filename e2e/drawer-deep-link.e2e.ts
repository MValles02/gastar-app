// A drawer URL loaded directly (notification, email, new tab) opens its parent screen with the drawer over it.
import { expect, test } from '@playwright/test';
import { gotoHydrated, pathOf } from './helpers';

test('a direct load of a movement URL opens it over /movements and closes back to it', async ({
	page
}) => {
	await gotoHydrated(page, '/movements');
	const row = page.locator('main li', { has: page.locator('a[href*="movements/"]') }).first();
	const link = row.locator('a[href*="movements/"]').first();
	const href = await pathOf(link);
	// The row's first line is its title.
	const description = (await link.innerText()).split('\n')[0].trim();

	await gotoHydrated(page, href);
	const dialog = page.getByRole('dialog');
	await expect(dialog).toBeVisible();
	await expect(dialog).toContainText(description);
	expect(new URL(page.url()).pathname).toBe('/movements');
	expect(new URL(page.url()).searchParams.has('drawer')).toBe(false);

	await page.keyboard.press('Escape');
	await expect(dialog).toHaveCount(0);
	expect(new URL(page.url()).pathname).toBe('/movements');
});
