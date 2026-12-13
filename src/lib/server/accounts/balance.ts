import type { Currency } from '#lib/money.ts';
import type { MovementType } from '#lib/movement.ts';

export type TypeSum = { type: MovementType; amount: number };

export const hasAccounts = (
	summary: { currency: Currency; count: number }[],
	currency?: Currency
): boolean => summary.some((s) => (!currency || s.currency === currency) && s.count > 0);

const sumOf = (sums: TypeSum[], type: MovementType) =>
	sums.filter((s) => s.type === type).reduce((a, s) => a + s.amount, 0);

export function totalBalance(initial: number, originSums: TypeSum[], transfersIn: number): number {
	return (
		initial +
		sumOf(originSums, 'income') -
		sumOf(originSums, 'outcome') -
		sumOf(originSums, 'transfer') +
		transfersIn
	);
}

export function monthNet(sums: TypeSum[]): number {
	return sumOf(sums, 'income') - sumOf(sums, 'outcome');
}
