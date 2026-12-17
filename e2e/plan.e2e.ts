import { expect, test } from '@playwright/test';
import {
	deleteRows,
	fillMovement,
	fillRule,
	findMovements,
	gotoHydrated,
	OTHER_EMAIL,
	pick,
	post,
	rule,
	save,
	signedInAs
} from './helpers';

test.use(signedInAs(OTHER_EMAIL));

/** Deletes otro's movements, then rules, whose description contains `description`. */
async function cleanup(description: string) {
	await deleteRows('movements', OTHER_EMAIL, description);
	await deleteRows('recurring_movements', OTHER_EMAIL, description);
}

test('a rule drawer saves its amount with Guardar, deactivates, activates and deletes', async ({
	page
}) => {
	const description = 'Ciclo e2e';
	try {
		await fillRule(page, {
			description,
			amount: '900',
			day: '20',
			account: 'Otra cuenta pesos',
			category: 'Ajena'
		});
		await page.getByRole('button', { name: 'Guardar' }).click();
		await expect(page.getByRole('dialog')).toBeHidden();
		await expect(page).toHaveURL(/\/plan$/);
		const href = await rule(page, description).getByRole('link').getAttribute('href');
		expect(href).toMatch(/^\/plan\/recurring\/[0-9a-f-]{36}$/);
		await gotoHydrated(page, href!);

		const dialog = page.getByRole('dialog');
		await expect(dialog.locator('input[name="amount"]')).toHaveValue('900');
		await dialog.locator('input[name="amount"]').fill('1200');
		await save(dialog).click();
		await expect(dialog).toBeHidden();
		await expect(rule(page, description)).toContainText('1.200');

		// A POST that tries to flip the type: the server ignores it.
		const detail = href!;
		const res = await post(page, `${detail}?/update`, { type: 'income', amount: '1.300' });
		expect(res.ok()).toBe(true);
		await page.goto('/plan');
		await expect(rule(page, description)).toContainText('1.300');
		await expect(
			page
				.getByRole('region', { name: 'Ingresos fijos' })
				.getByRole('listitem')
				.filter({ hasText: description })
		).toHaveCount(0);
		await gotoHydrated(page, detail);

		await page.getByRole('button', { name: 'Desactivar' }).click();
		await page.getByRole('alertdialog').getByRole('button', { name: 'Desactivar' }).click();
		await expect(page.getByRole('button', { name: 'Activar', exact: true })).toBeVisible();
		await page.getByRole('button', { name: 'Activar', exact: true }).click();
		await expect(page.getByRole('button', { name: 'Desactivar' })).toBeVisible();

		await page.getByRole('button', { name: 'Eliminar' }).click();
		await page.getByRole('alertdialog').getByRole('button', { name: 'Eliminar' }).click();
		await expect(page.getByRole('dialog')).toBeHidden();
		await expect(page).toHaveURL(/\/plan$/);
		await expect(page.getByText(description)).toHaveCount(0);
	} finally {
		await cleanup(description);
	}
});

test('a payment edited to an account in another currency no longer marks the rule Pagado', async ({
	page
}) => {
	const description = 'Pago moneda e2e';
	try {
		await fillRule(page, {
			description,
			amount: '1.500',
			day: '15',
			account: 'Otra cuenta pesos',
			category: 'Ajena'
		});
		await page.getByRole('button', { name: 'Guardar' }).click();
		await expect(page.getByRole('dialog')).toBeHidden();
		await expect(page).toHaveURL(/\/plan$/);
		// A payment with the rule's description (any case) on a pesos account links itself to the rule.
		await fillMovement(page, {
			type: 'Gasto',
			amount: '1.500',
			description: description.toUpperCase(),
			account: 'Otra cuenta pesos',
			category: 'Ajena'
		});
		await page.getByRole('button', { name: 'Guardar', exact: true }).click();
		await expect(page.getByText('Movimiento guardado.')).toBeVisible();
		await page.goto('/plan');
		await expect(rule(page, description)).toContainText('Pagado');

		const [href] = await findMovements(page, description.toUpperCase(), 'ARS');
		await gotoHydrated(page, new URL(href).pathname);
		await pick(page, 'Cuenta', 'Otra cuenta');
		await save(page.getByRole('dialog')).click();
		await expect(page.getByRole('dialog')).toBeHidden();

		await page.goto('/plan');
		await expect(rule(page, description)).toBeVisible();
		await expect(rule(page, description)).not.toContainText('Pagado');
	} finally {
		await cleanup(description);
	}
});
