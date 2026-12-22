import type { Currency } from '#lib/money.ts';
import { and, eq, isNull } from 'drizzle-orm';
import { categories, financialAccounts, movements } from '../db/schema';
import { inRange, isIncomeOrOutcome, localMonth, sumOfType, type Range } from '../db/sql';
import { ownedMovements } from '../access';
import { categorizedFlow } from '../categories/queries';

export function categorySums(userId: string, cur: Currency, range: Range) {
	return ownedMovements(userId, {
		id: categories.id,
		name: categories.name,
		color: categories.color,
		icon: categories.icon,
		outcome: sumOfType('outcome'),
		income: sumOfType('income')
	})
		.innerJoin(categories, categorizedFlow(userId))
		.where(and(eq(financialAccounts.currency, cur), inRange(range)))
		.groupBy(categories.id, categories.name, categories.color, categories.icon);
}

/** Per local month income and outcome in one currency; transfers never count. */
export function monthlyFlows(userId: string, cur: Currency, range: Range) {
	return ownedMovements(userId, {
		month: localMonth,
		income: sumOfType('income'),
		outcome: sumOfType('outcome')
	})
		.where(and(eq(financialAccounts.currency, cur), isIncomeOrOutcome, inRange(range)))
		.groupBy(localMonth);
}

/** Spending in one currency outside fixed payments: outcomes with no linked rule, refunds not deducted. */
export async function variableOutcome(userId: string, cur: Currency, range: Range) {
	const [row] = await ownedMovements(userId, { outcome: sumOfType('outcome') }).where(
		and(eq(financialAccounts.currency, cur), isNull(movements.recurringId), inRange(range))
	);
	return row.outcome;
}
