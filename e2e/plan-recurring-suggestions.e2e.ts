import { expect, test, type Page } from '@playwright/test';
import { dayStart, insert, monthDay, newUser, post, signedInAs, gotoHydrated } from './helpers';

// Rules of the "Detectamos que se repiten" list (recurringCandidates + recurringSuggestions), for one fresh
// user. Each test arranges its own data under a unique description, so the tests are independent of each
// other and of the seed; another user's outcomes are covered in isolation.e2e.ts. Not covered here (the
// app cannot create such rows, so no E2E can arrange them): an outcome without a category (DB check), an
// outcome in an income-only category (kind lock) and descriptions that differ only by surrounding
// whitespace (both forms trim on save).
test.use(signedInAs('suggestions'));

const ids = { user: '', account: '', usd: '', archived: '', food: '', both: '' };

test.beforeAll(async () => {
	ids.user = (await newUser('suggestions')).id;
	const [icon, color] = ['tag', 'green'];
	[ids.account, ids.usd, ids.archived] = await insert(
		'financial_accounts',
		[
			['Caja sug e2e', 'ARS'],
			['Dólares sug e2e', 'USD'],
			['Vieja sug e2e', 'ARS']
		].map(([name, currency]) => ({
			owner_id: ids.user,
			name,
			currency,
			initial_balance: 0,
			icon,
			color
		}))
	);
	[ids.food, ids.both] = await insert('categories', [
		{ user_id: ids.user, name: 'Comida sug e2e', kind: 'outcome', color, icon },
		{ user_id: ids.user, name: 'Mixta sug e2e', kind: null, color, icon }
	]);
});

type Mv = { description: string; amount?: number; account?: string; category?: string };

/** Inserts one outcome per entry of `backs` (months ago), $12.345 by default, optionally linked to a rule. */
const addOutcomes = (mv: Mv, backs = [2, 3, 4], recurring_id: string | null = null) =>
	insert(
		'movements',
		backs.map((back) => ({
			user_id: ids.user,
			type: 'outcome',
			amount: mv.amount ?? 12_345_00,
			description: mv.description,
			account_id: mv.account ?? ids.account,
			category_id: mv.category ?? ids.food,
			recurring_id,
			occurred_at: dayStart(monthDay(back))
		}))
	);

const suggestions = (page: Page) => page.goto('/plan/setup?step=2');
const row = (page: Page, text: string) => page.getByRole('link', { name: new RegExp(text) });

test('outcomes that do not repeat once a month for 3 months, vary over 30 %, or are linked or archived are not suggested', async ({
	page
}) => {
	await addOutcomes({ description: 'Dos meses sug e2e' }, [2, 3]);
	await addOutcomes({ description: 'Tres meses sug e2e' });
	await addOutcomes({ description: 'Dos veces sug e2e' }, [2, 2, 3, 4]);
	await addOutcomes({ description: 'Variable sug e2e', amount: 10_000_00 }, [3, 4]);
	await addOutcomes({ description: 'Variable sug e2e', amount: 13_100_00 }, [2]);
	// The rule has another name, so only the link (not the rule-name rule) can hide the group.
	const [rule] = await insert('recurring_movements', [
		{
			user_id: ids.user,
			type: 'outcome',
			description: 'Regla vinc sug e2e',
			amount: 12_345_00,
			day_of_month: 15,
			account_id: ids.account,
			category_id: ids.food
		}
	]);
	await addOutcomes({ description: 'Vinculado sug e2e' }, undefined, rule);
	await addOutcomes({ description: 'Archivada sug e2e', account: ids.archived });
	await addOutcomes({ description: 'Dolar sug e2e', account: ids.usd });

	await suggestions(page);
	await expect(row(page, 'Tres meses sug e2e')).toHaveCount(1);
	await expect(row(page, 'Archivada sug e2e')).toHaveCount(1);
	await expect(row(page, 'Dos meses sug e2e')).toHaveCount(0);
	await expect(row(page, 'Dos veces sug e2e')).toHaveCount(0);
	await expect(row(page, 'Variable sug e2e')).toHaveCount(0);
	await expect(row(page, 'Vinculado sug e2e')).toHaveCount(0);
	await expect(row(page, 'Dolar sug e2e')).toHaveCount(1);

	expect((await post(page, `/accounts/${ids.archived}?/archive`)).ok()).toBe(true);
	await suggestions(page);
	await expect(row(page, 'Archivada sug e2e')).toHaveCount(0);
});

test('grouping is case-insensitive, any category kind is suggested, the amount averages the months and prefills the rule', async ({
	page
}) => {
	// One movement per month, each with different casing: only one group has 3 months.
	await addOutcomes({ description: 'Mayus sug e2e' }, [2]);
	await addOutcomes({ description: 'MAYUS SUG E2E' }, [3]);
	await addOutcomes({ description: 'mayus sug e2e' }, [4]);
	await addOutcomes({ description: 'Mixta sug e2e', category: ids.both });
	// Raises of 30 % and 23 %: each step is within the limit, though the whole change is 60 %.
	await addOutcomes({ description: 'Aumento sug e2e', amount: 10_000_00 }, [4]);
	await addOutcomes({ description: 'Aumento sug e2e', amount: 13_000_00 }, [3]);
	await addOutcomes({ description: 'Aumento sug e2e', amount: 16_000_00 }, [2]);
	await suggestions(page);
	await expect(row(page, 'sug e2e').filter({ hasText: /mayus/i })).toHaveCount(1);
	await expect(row(page, 'Mixta sug e2e')).toHaveCount(1);
	await expect(row(page, 'Aumento sug e2e')).toContainText('13.000');

	await gotoHydrated(page, '/plan/setup?step=2');
	await row(page, 'Aumento sug e2e').click();
	const drawer = page.getByRole('dialog', { name: 'Nuevo pago fijo' });
	await expect(drawer.locator('input[name="description"]')).toHaveValue('Aumento sug e2e');
	await expect(drawer.locator('input[name="amount"]')).toHaveValue('13.000');
	await expect(drawer.getByRole('button', { name: /^Cuenta/ })).toContainText('Caja sug e2e');
	await expect(drawer.getByRole('button', { name: /^Categoría/ })).toContainText('Comida sug e2e');
});
