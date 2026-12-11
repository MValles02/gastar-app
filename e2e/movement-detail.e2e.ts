// A movement's drawer over the list: the movement form, prefilled; Guardar saves every change at
// once, closes the drawer and toasts "Guardado."; Eliminar always confirms. Runs as `otro` (the demo
// user's totals are read by other specs): each test creates its own ARS accounts "<desc> A"/"<desc> B"
// and categories "<desc> C1"/"<desc> C2", plus a movement dated in the past, and removes them afterwards.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { es } from '../src/lib/copy/es';
import {
	createVia,
	deleteMovements,
	fillRate,
	gotoHydrated,
	linkId,
	login,
	OTHER_EMAIL,
	PHONE,
	pick,
	pickMovementDate,
	post,
	postDelete,
	save
} from './helpers';

test.use({ viewport: PHONE });

const created: string[] = [];
const createdUrls: string[] = [];

test.beforeEach(async ({ page }) => {
	await login(page, OTHER_EMAIL);
});

test.afterEach(async ({ page, baseURL }) => {
	for (const prefix of created.splice(0)) await deleteMovements(page, baseURL!, prefix);
	for (const url of createdUrls.splice(0)) await postDelete(page, baseURL!, url);
});

type Seed = {
	type?: 'outcome' | 'transfer';
	amount?: string;
	/** 'A' or 'B' (this test's ARS accounts) or 'USD' (the seeded USD account). */
	account?: 'A' | 'B' | 'USD';
	destination?: 'A' | 'B' | 'USD';
	rate?: string;
	date?: string;
};

const fixture = { c1: '', c2: '', A: '', B: '' };

/** Creates this test's accounts and categories and one movement (2023-03-27, a Monday); returns its description. */
async function arrange(page: Page, baseURL: string, seed: Seed = {}) {
	const description = `Detalle ${Date.now()}`;
	created.push(description);
	const create = async (path: string, form: Record<string, string>) => {
		const id = await createVia(page, baseURL, path, form);
		createdUrls.push(path.replace('/new', '/' + id));
		return id;
	};
	const account = (name: string, color: string) =>
		create('/accounts/new', { name, currency: 'ARS', initialBalance: '0', icon: 'bank', color });
	const ids = {
		A: await account(`${description} A`, 'green'),
		B: await account(`${description} B`, 'blue'),
		USD: ''
	};
	const c1 = await create('/categories/new', {
		name: `${description} C1`,
		color: 'blue',
		icon: 'tag',
		kind: ''
	});
	Object.assign(fixture, { c1, A: ids.A, B: ids.B });
	fixture.c2 = await create('/categories/new', {
		name: `${description} C2`,
		color: 'red',
		icon: 'tag',
		kind: ''
	});
	await page.goto('/accounts');
	ids.USD = await linkId(page.getByRole('link', { name: /^Otra cuenta(?! pesos)/ }));
	const res = await post(page, baseURL, '/movements/new', {
		type: seed.type ?? 'outcome',
		amount: seed.amount ?? '1000',
		description,
		accountId: ids[seed.account ?? 'A'],
		...(seed.type === 'transfer'
			? { destinationAccountId: ids[seed.destination ?? 'USD'], exchangeRate: seed.rate ?? '' }
			: { categoryId: c1 }),
		occurredAt: seed.date ?? '2023-03-27'
	});
	expect(res.ok()).toBe(true);
	return description;
}

const listUrl = (description: string) => `/movements?q=${encodeURIComponent(description)}&all=1`;

/** The list row of `description`, behind or without the drawer (CSS: the modal hides it from roles). */
const rowOf = (page: Page, description: string) => page.locator('a', { hasText: description });

/** Opens the list filtered to `description` and taps its row: the detail drawer. */
async function openDrawer(page: Page, description: string) {
	await gotoHydrated(page, listUrl(description));
	await rowOf(page, description).click();
	const drawer = page.getByRole('dialog');
	await expect(drawer).toBeVisible();
	return drawer;
}

/** Guardar: the drawer closes over the refreshed list and toasts. */
async function saveDrawer(page: Page, drawer: Locator) {
	await save(drawer).click();
	await expect(drawer).toHaveCount(0);
	await expect(page.getByText('Guardado.', { exact: true })).toBeVisible();
}

test('Guardar saves description, amount, account, category and date at once', async ({
	page,
	baseURL
}) => {
	const desc = await arrange(page, baseURL!);
	const drawer = await openDrawer(page, desc);
	await expect(drawer.locator('input[name="description"]')).toHaveValue(desc);
	await drawer.locator('input[name="description"]').fill(`${desc} nuevo`);
	await drawer.locator('input[name="amount"]').fill('2500');
	await pick(page, 'Cuenta', `${desc} B`);
	await pick(page, 'Categoría', `${desc} C2`);
	await pickMovementDate(page, '2023-03-28');
	await saveDrawer(page, drawer);

	const row = rowOf(page, `${desc} nuevo`);
	await expect(row).toContainText('$2.500');
	await expect(row).toContainText(`${desc} B`);
	await row.click();
	await expect(drawer.getByRole('button', { name: /^Categoría/ })).toContainText(`${desc} C2`);
	await expect(drawer.getByRole('button', { name: /^Fecha/ })).toContainText('mar 28 mar 2023');
});

test('Eliminar confirms: Cancelar keeps the movement, Eliminar removes it for good', async ({
	page,
	baseURL
}) => {
	const desc = await arrange(page, baseURL!);
	const drawer = await openDrawer(page, desc);
	const url = page.url();
	const remove = { name: es.lifecycle.delete, exact: true };

	await drawer.getByRole('button', remove).click();
	const confirm = page.getByRole('alertdialog');
	await confirm.getByRole('button', { name: es.ui.cancel }).click();
	await expect(confirm).toBeHidden();
	await expect(drawer).toBeVisible();
	await expect(rowOf(page, desc)).toHaveCount(1);

	await drawer.getByRole('button', remove).click();
	await page.getByRole('alertdialog').getByRole('button', remove).click();
	await expect(drawer).toHaveCount(0);
	expect(page.url()).toBe(url);
	await expect(rowOf(page, desc)).toHaveCount(0);
	// Not undoable: no Deshacer toast.
	await expect(page.getByRole('button', { name: 'Deshacer' })).toHaveCount(0);
});

test('a cross-currency Hacia needs a Cotización and saves converted at it', async ({
	page,
	baseURL
}) => {
	const desc = await arrange(page, baseURL!, { type: 'transfer', account: 'A', destination: 'B' });
	const drawer = await openDrawer(page, desc);
	await pick(page, 'Hacia', 'Otra cuenta');
	await save(drawer).click();
	await expect(drawer.getByText(es.movements.errors.rate)).toBeVisible();
	await fillRate(page, '1000');
	await expect(drawer.getByRole('listitem').filter({ hasText: 'En destino' })).toContainText(
		'US$1,00'
	);
	await saveDrawer(page, drawer);
	await rowOf(page, desc).click();
	await expect(drawer.getByRole('button', { name: /^Hacia/ })).toContainText('Otra cuenta');
	await expect(drawer.getByRole('button', { name: 'Cotización: 1.000' })).toBeVisible();
});

/** Archives an account or category of this test through its own action. */
async function archive(page: Page, baseURL: string, path: string) {
	expect((await post(page, baseURL, `${path}?/archive`, {})).ok()).toBe(true);
}

test('a movement keeps its own archived category and account on save; picking another archived one is rejected', async ({
	page,
	baseURL
}) => {
	const desc = await arrange(page, baseURL!);
	await archive(page, baseURL!, `/categories/${fixture.c1}`);
	await archive(page, baseURL!, `/accounts/${fixture.A}`);
	const drawer = await openDrawer(page, desc);
	await drawer.locator('input[name="amount"]').fill('1500');
	await saveDrawer(page, drawer);
	await expect(rowOf(page, desc)).toContainText('$1.500');

	await archive(page, baseURL!, `/categories/${fixture.c2}`);
	await archive(page, baseURL!, `/accounts/${fixture.B}`);
	const href = await rowOf(page, desc).getAttribute('href');
	const update = async (form: Record<string, string>) => {
		const res = await page.request.post(`${href}?/update`, {
			form: {
				type: 'outcome',
				amount: '1500',
				description: desc,
				accountId: fixture.A,
				categoryId: fixture.c1,
				occurredAt: '2023-03-27',
				...form
			},
			headers: { origin: baseURL!, 'x-sveltekit-action': 'true' }
		});
		const body = await res.json();
		expect(body.type).toBe('failure');
		return body.data as string;
	};
	expect(await update({ categoryId: fixture.c2 })).toContain(es.movements.errors.archivedCategory);
	expect(await update({ accountId: fixture.B })).toContain(es.movements.errors.archivedAccount);
});
