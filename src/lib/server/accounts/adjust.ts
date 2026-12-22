import { dayStart, localDay } from '#lib/dates.ts';
import { es } from '#lib/copy/es.ts';
import { balanceGap, parseAmount } from '#lib/money.ts';
import { getCategory } from '../categories/queries';
import { db } from '../db';
import { isUuid } from '../db/util';
import { amountFor, readFields, type FormParse } from '../forms';
import { resolveMovement } from '../movements/form';
import { createMovement } from '../movements/queries';
import { lockAccountWithBalance } from './queries';

type AdjustErrors = Partial<Record<'form' | 'amount' | 'categoryId', string>>;
type AdjustResult = FormParse<{ movementId: string }, Record<string, string>, AdjustErrors>;

/**
 * Brings the account's balance to the typed `amount` with an ordinary movement of today: an outcome when
 * money is missing, an income when there is more. The difference is worked out here, on the balance of
 * this moment with the account locked, so a repeated submit finds none and adds nothing. Null when the
 * account is not the user's.
 */
export async function adjustBalance(
	userId: string,
	accountId: string,
	fd: FormData
): Promise<AdjustResult | null> {
	const values = readFields(fd, ['amount', 'categoryId']);
	const actual = parseAmount(values.amount);
	const [category] = isUuid(values.categoryId) ? await getCategory(userId, values.categoryId) : [];

	return db.transaction(async (tx) => {
		const account = await lockAccountWithBalance(tx, userId, accountId);
		if (!account) return null;
		const fail = (errors: AdjustErrors) => ({ ok: false as const, values, errors });
		if (account.archivedAt) return fail({ form: es.accounts.adjust.archived });
		if (actual === null) return fail({ amount: es.accounts.errors.initialBalance });
		const whole = amountFor(account.currency)(actual);
		if (whole) return fail({ amount: whole });

		const gap = balanceGap(account.balance, actual, account.currency);
		if (gap === 0) return fail({ amount: es.accounts.adjust.same });
		const amount = Math.abs(gap);
		const resolved = resolveMovement(
			{
				type: gap > 0 ? 'income' : 'outcome',
				occurredAt: dayStart(localDay(new Date()))!,
				description: es.accounts.adjust.description,
				amount,
				accountId,
				destinationAccountId: null,
				categoryId: category?.id ?? null,
				exchangeRate: null
			},
			{ origin: account, category },
			// The difference keeps the balance's cents, as an imported amount does.
			{ accountIds: [], categoryId: null, amount }
		);
		if (!resolved.ok)
			return fail({ form: resolved.errors.accountId, categoryId: resolved.errors.categoryId });
		const [{ id }] = await createMovement(userId, resolved.row, { tx });
		return { ok: true, values, data: { movementId: id } };
	});
}
