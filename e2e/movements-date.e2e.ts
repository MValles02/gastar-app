import { expect, test, type Page } from '@playwright/test';
import { es } from '../src/lib/copy/es';
import { cleanupAfterEach, dayStart, idByName, post, SEED_EMAIL, todayInAppTz } from './helpers';

/** A past day's section heading (long form, e.g. "Jueves 29 de febrero de 2024"); matched by its start. */
const heading = (weekdayAndDay: string) => new RegExp(`^${weekdayAndDay} `);

const unique = cleanupAfterEach(SEED_EMAIL);

/** The form of a 1-peso outcome on Banco Galicia / Supermercado dated `date`. */
async function outcome(description: string, date: string) {
	return {
		type: 'outcome',
		occurredAt: date,
		description,
		amount: '1',
		accountId: await idByName('financial_accounts', SEED_EMAIL, 'Banco Galicia'),
		categoryId: await idByName('categories', SEED_EMAIL, 'Supermercado')
	};
}

/** Creates a 1-peso outcome dated `date` through the form action. */
async function create(page: Page, description: string, date: string) {
	const res = await post(page, '/movements/new', await outcome(description, date));
	expect(res.ok()).toBe(true);
}

test('a datetime is rejected and nothing is saved', async ({ page }) => {
	const desc = unique('Fecha hora');
	const res = await post(page, '/movements/new', await outcome(desc, '2024-02-27T15:45'), true);
	const body = await res.json();
	expect(body.status).toBe(400);
	expect(body.data).toContain(es.movements.errors.date);
	await page.goto(`/movements?q=${encodeURIComponent(desc)}`);
	await expect(page.getByText(desc)).toHaveCount(0);
});

test('the day heading totals the day net (income minus outcome)', async ({ page }) => {
	const prefix = unique('Total dia');
	await create(page, `${prefix} a`, '2024-02-29');
	await create(page, `${prefix} b`, '2024-02-29');
	const income = {
		...(await outcome(`${prefix} c`, '2024-02-29')),
		type: 'income',
		amount: '10',
		categoryId: await idByName('categories', SEED_EMAIL, 'Sueldo')
	};
	expect((await post(page, '/movements/new', income)).ok()).toBe(true);
	await page.goto(`/movements?q=${encodeURIComponent(prefix)}&all=1`);
	await expect(
		page
			.locator('section', {
				has: page.getByRole('heading', { name: heading('jue 29') })
			})
			.locator('.day-total')
	).toContainText('$8');
});

test('movements dated after today are listed by default, in one group with their total', async ({
	page
}) => {
	const prefix = unique('Futuro');
	const inDays = (n: number) =>
		new Date(dayStart(todayInAppTz()).getTime() + n * 86_400_000).toISOString().slice(0, 10);
	await create(page, `${prefix} a`, inDays(1));
	await create(page, `${prefix} b`, inDays(40));
	const upcoming = page.getByRole('region', { name: es.movements.upcoming });

	await page.goto('/movements');
	await expect(upcoming.getByText(`${prefix} a`)).toBeVisible();
	await expect(upcoming.getByText(`${prefix} b`)).toBeVisible();

	await page.goto(`/movements?q=${encodeURIComponent(prefix)}`);
	await expect(upcoming.locator('.day-total')).toContainText('$2');
});

test('a search covers every date and ignores accents, unless a range is chosen', async ({
	page
}) => {
	const desc = unique('Café Ñandú');
	await create(page, desc, '2024-02-27');
	const q = encodeURIComponent(desc.replace('Café Ñandú', 'cafe nandu'));
	await page.goto(`/movements?q=${q}`);
	await expect(page.getByText(desc)).toBeVisible();
	await page.goto(`/movements?q=${q}&from=2024-03-01&to=2024-03-31`);
	await expect(page.getByText(es.movements.empty.noResults)).toBeVisible();
});

test('a legacy non-midnight row uses its Buenos Aires date everywhere', async ({ page }) => {
	const list = '/movements?q=Legado&all=1';
	await page.goto(list);
	await expect(
		page
			.locator('section', {
				has: page.getByRole('heading', { name: heading('vie 14') })
			})
			.getByText('Legado fin del día')
	).toBeVisible();
	await page.goto(`${list}&from=2025-03-14&to=2025-03-14`);
	await expect(page.getByText('Legado fin del día')).toBeVisible();
	await page.goto(`${list}&from=2025-03-15&to=2025-03-15`);
	await expect(page.getByText(es.movements.empty.noResults)).toBeVisible();

	await page.goto(list);
	await page.getByText('Legado fin del día').click();
	await expect(page.getByRole('dialog').getByRole('button', { name: /^Fecha/ })).toContainText(
		'vie 14 mar 2025'
	);
});
