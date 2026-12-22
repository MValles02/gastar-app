import { shiftMonth } from '#lib/dates.ts';
import { CURRENCIES, type Currency } from '#lib/money.ts';
import { effectiveSavings, type PlanSavings, type RuleState } from '#lib/plan.ts';
import type { MovementType } from '#lib/movement.ts';
import { activeTotal, toPlanCurrency } from './summary';

type ProjectedRule = RuleState & {
	type: MovementType;
	amount: number;
	currency: Currency;
	/** Its last month; null = no end. */
	endsMonth: string | null;
};

/**
 * Pure: the `n` months after `ym` in plan pesos, at today's amounts and `rate`. Only what the active rules
 * commit (never this month's received income, nor limits), summed per currency and converted once (USD left
 * out without a rate). A one-month plan saves nothing in later months.
 */
export function projectMonths(p: {
	rules: ProjectedRule[];
	plan: PlanSavings & { month: string | null };
	rate: number | null;
	ym: string;
	n: number;
}) {
	const total = (rules: ProjectedRule[], type: 'income' | 'outcome') =>
		CURRENCIES.reduce((a, cur) => {
			const own = rules.filter((r) => r.currency === cur);
			return a + (toPlanCurrency(activeTotal(own, type), cur, p.rate) ?? 0);
		}, 0);
	const openEnded = p.rules.filter((r) => r.endsMonth === null);

	return Array.from({ length: p.n }, (_, i) => {
		const ym = shiftMonth(p.ym, i + 1);
		const ending = p.rules.filter((r) => r.endsMonth !== null && r.endsMonth >= ym);
		const income = total(openEnded, 'income') + total(ending, 'income');
		const bills = total(openEnded, 'outcome');
		const installments = total(ending, 'outcome');
		const savings = p.plan.month === null ? effectiveSavings(p.plan, income) : 0;
		return { ym, bills, installments, free: income - bills - installments - savings };
	});
}
