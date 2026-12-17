import { expect, test, type Page } from '@playwright/test';
import { es } from '../src/lib/copy/es';
import { visaStatement } from './galicia-pdf';
import {
	findMovements,
	insert,
	monthDay,
	newUser,
	openItem,
	pick,
	post,
	rule,
	setCurrencyCookie,
	signedInAs,
	todayInAppTz,
	upload,
	gotoHydrated
} from './helpers';

// Fixed payments link to imported charges: by description (amount follows the charge) and by an explicit,
// remembered choice. One fresh user; the rules and the Galicia connection are inserted in beforeAll.
test.describe.configure({ mode: 'serial' });

let page: Page;
const user = { id: '', account: '', category: '' };

/** DD-MM-YY of a YYYY-MM-DD day, the way the statement prints it. */
const statementDate = (ymd: string) => `${ymd.slice(8)}-${ymd.slice(5, 7)}-${ymd.slice(2, 4)}`;

/** Uploads a statement and waits for the import to land on /imports. */
async function uploadStatement(pdf: Buffer) {
	await upload(page, pdf);
	await expect(page).toHaveURL(/\/imports/);
}

/** Inserts the user's outcome rules (description, amount in minor units, day of month) on Caja pesos. */
const rules = (...list: [string, number, number][]) =>
	insert(
		'recurring_movements',
		list.map(([description, amount, day_of_month]) => ({
			user_id: user.id,
			type: 'outcome',
			description,
			amount,
			day_of_month,
			account_id: user.account,
			category_id: user.category
		}))
	);

test.beforeAll(async ({ browser }) => {
	user.id = (await newUser('recurring-link')).id;
	const [icon, color] = ['tag', 'green'];
	const [ars, usd] = await insert('financial_accounts', [
		{ owner_id: user.id, name: 'Caja pesos', currency: 'ARS', initial_balance: 0, icon, color },
		{ owner_id: user.id, name: 'Caja dólares', currency: 'USD', initial_balance: 0, icon, color }
	]);
	user.account = ars;
	[user.category] = await insert('categories', [
		{ user_id: user.id, name: 'Fijos', kind: 'outcome', color, icon }
	]);
	await rules(['Café Inventado', 2_000_00, 10], ['Teléfono', 9_000_00, 10]);
	await insert('galicia_connections', [
		{ user_id: user.id, ars_account_id: ars, usd_account_id: usd }
	]);
	page = await browser.newPage(signedInAs('recurring-link'));
	await setCurrencyCookie(page, 'ARS');
});

test.afterAll(async () => {
	await page.context().close();
});

test('an imported charge matching a rule by description is linked on approval', async () => {
	await uploadStatement(
		visaStatement({
			number: 'VI00000000005555551',
			cafe: { reference: 'CAFE INVENTADO', voucher: '000456', date: statementDate(todayInAppTz()) }
		})
	);
	await openItem(page, 'CAFE INVENTADO');
	await pick(page, 'Categoría', 'Fijos');
	await page.getByRole('button', { name: 'Aprobar', exact: true }).click();
	await expect(page.getByText('Movimiento aprobado.')).toBeVisible();

	await page.goto('/plan');
	await expect(rule(page, 'Café Inventado')).toContainText('Pagado');
	expect(await findMovements(page, 'CAFE INVENTADO')).toHaveLength(1);

	// The rule follows the charge (2.500,50 rounds to whole pesos) and remembers what it was.
	await page.goto('/plan');
	await rule(page, 'Café Inventado').getByRole('link').click();
	await expect(page.locator('input[name="amount"]')).toHaveValue('2.501');
	await expect(page.getByText('Antes $2.000')).toBeVisible();

	// Deleting (or undoing) that charge puts the rule's amount back.
	for (const href of await findMovements(page, 'CAFE INVENTADO'))
		await post(page, `${href}?/delete`);
	await page.goto('/plan');
	await rule(page, 'Café Inventado').getByRole('link').click();
	await expect(page.locator('input[name="amount"]')).toHaveValue('2.000');
	await expect(page.getByText('Antes $')).toHaveCount(0);
});

test('Inicio counts a fixed payment as unpaid until it is paid', async () => {
	// Day 31 clamps to the month's last day, so it is always today or later.
	await rules(['Vence Fin De Mes', 1_500_00, 31]);
	const bills = (paid: string) =>
		page.getByRole('link', { name: es.home.billsValue(paid, '$12.500') });

	await gotoHydrated(page, '/');
	await expect(bills('$0')).toBeVisible();

	// A matching charge links to the rule by description and pays it.
	const res = await post(page, '/movements/new', {
		type: 'outcome',
		amount: '1500',
		description: 'Vence Fin De Mes',
		accountId: user.account,
		categoryId: user.category,
		occurredAt: todayInAppTz()
	});
	expect(res.ok()).toBe(true);
	await gotoHydrated(page, '/');
	await expect(bills('$1.500')).toBeVisible();
});

test("a remembered explicit link links next month's item with another description", async () => {
	await uploadStatement(
		visaStatement({
			number: 'VI00000000005555552',
			cafe: {
				reference: 'MOVISTAR DA 000000583683789',
				voucher: '000901',
				date: statementDate(monthDay(2, 10))
			}
		})
	);
	await openItem(page, 'MOVISTAR DA');
	await pick(page, 'Categoría', 'Fijos');
	await pick(page, es.ui.fixed.outcome, 'Teléfono');
	await page.getByRole('switch', { name: es.imports.review.remember('') }).check();
	await page.getByRole('button', { name: 'Aprobar', exact: true }).click();
	await expect(page.getByText('Movimiento aprobado.')).toBeVisible();

	// Last month's charge does not pay this month.
	await page.goto('/plan');
	await expect(rule(page, 'Teléfono')).not.toContainText(es.plan.recurring.due.outcome(10));

	// This month: same merchant, another code; the upload auto-approves it into the remembered rule.
	await uploadStatement(
		visaStatement({
			number: 'VI00000000005555553',
			cafe: {
				reference: 'MOVISTAR DA 000000600111222',
				voucher: '000902',
				date: statementDate(todayInAppTz())
			}
		})
	);
	await page.goto('/plan');
	await expect(rule(page, 'Teléfono')).toContainText(es.plan.recurring.due.outcome(10));
});
