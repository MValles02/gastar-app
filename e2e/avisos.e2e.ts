import { expect, test, type Page } from '@playwright/test';
import {
	dayStart,
	deleteRows,
	idByName,
	insert,
	OTHER_EMAIL,
	signedInAs,
	todayInAppTz,
	userId,
	withDb
} from './helpers';

// Runs as `otro` (ARS account "Otra cuenta pesos", category "Ajena"). Other specs change his data too, so
// every assertion is about one uniquely named row, never a count.
test.use(signedInAs(OTHER_EMAIL));

const alertRow = (page: Page, text: string) => page.getByRole('listitem').filter({ hasText: text });

test('an exceeded limit raises an alert that opens that limit', async ({ page }) => {
	const description = `Límite aviso e2e ${Date.now()}`;
	const user_id = await userId(OTHER_EMAIL);
	const category_id = await idByName('categories', OTHER_EMAIL, 'Ajena');
	// A $1 Ajena limit and a $2 outcome. The insert fails if another spec gave otro an ARS plan.
	const [plan_id] = await insert('spending_plans', [{ user_id, currency: 'ARS', month: null }]);
	try {
		await insert('plan_category_limits', [{ plan_id, category_id, amount: 1_00 }]);
		await insert('movements', [
			{
				user_id,
				type: 'outcome',
				amount: 2_00,
				description,
				account_id: await idByName('financial_accounts', OTHER_EMAIL, 'Otra cuenta pesos'),
				category_id,
				occurred_at: dayStart(todayInAppTz())
			}
		]);

		await page.goto('/notifications');
		await alertRow(page, 'Ajena').getByRole('link').click();
		await expect(page.getByRole('dialog', { name: 'Límite de Ajena' })).toBeVisible();
	} finally {
		await deleteRows('movements', OTHER_EMAIL, description);
		await withDb((sql) => sql`delete from spending_plans where id = ${plan_id}`);
	}
});
