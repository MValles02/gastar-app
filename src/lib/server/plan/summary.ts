import { daysInMonth, elapsedDays } from '#lib/dates.ts';
import { convertAmount, CURRENCIES, type Currency } from '#lib/money.ts';
import {
	isRecurringActive,
	PLAN_CURRENCY,
	limitPace,
	paceOf,
	type PlanStatus,
	type RecurringStatus,
	type RecurringType,
	type RuleState
} from '#lib/plan.ts';
import type { MovementType } from '#lib/movement.ts';

export function convertTo(
	amount: number,
	from: Currency,
	to: Currency,
	rate: number | null
): number | null {
	if (from === to) return amount;
	return rate === null ? null : convertAmount(amount, rate, from, to);
}

export const toPlanCurrency = (amount: number, cur: Currency, rate: number | null) =>
	convertTo(amount, cur, PLAN_CURRENCY, rate);

export function recurringStatus(dayOfMonth: number, paid: boolean, ym: string) {
	const status: RecurringStatus = paid ? 'paid' : 'pending';
	return { day: Math.min(dayOfMonth, daysInMonth(ym)), status };
}

type TotalRule = RuleState & { type: MovementType; amount: number };

export function activeTotal(rules: TotalRule[], type: RecurringType) {
	return rules
		.filter((r) => r.type === type && isRecurringActive(r))
		.reduce((a, r) => a + r.amount, 0);
}

/**
 * Pure: the month's income in plan pesos, and the part of it that was planned. Per currency and category
 * it is the active income rules or what came in (`monthIncomes`), whichever is higher: a salary not
 * collected yet counts as planned, and one collected (in parts, or with extra) never counts twice.
 * Summed per currency, then converted once (USD at `rate`, left out without one).
 */
export function planIncomeInPesos(
	rules: (TotalRule & { currency: Currency; categoryId: string })[],
	received: { currency: Currency; categoryId: string; amount: number }[],
	rate: number | null
) {
	let income = 0;
	let planned = 0;
	for (const cur of CURRENCIES) {
		const own = rules.filter((r) => r.currency === cur);
		const got = new Map(
			received.filter((r) => r.currency === cur).map((r) => [r.categoryId, r.amount])
		);
		const sum = [...new Set([...own.map((r) => r.categoryId), ...got.keys()])].reduce(
			(a, id) =>
				a +
				Math.max(
					activeTotal(
						own.filter((r) => r.categoryId === id),
						'income'
					),
					got.get(id) ?? 0
				),
			0
		);
		income += toPlanCurrency(sum, cur, rate) ?? 0;
		planned += toPlanCurrency(activeTotal(own, 'income'), cur, rate) ?? 0;
	}
	return { income, planned };
}

/** A plan for another month (not repeating) counts as no plan. */
export const isCurrentPlan = (plan: { month: string | null }, ym: string) =>
	plan.month === null || plan.month === ym;

/**
 * Pure: month outcomes and reimbursements (one currency). Per category, spending is outcomes minus
 * reimbursements (incomes with no rule), never below 0. `total` is all spending (what Reportes calls
 * Gastos), including payments linked to an active rule; `variable` and `byCategory` leave those out
 * (limits track variable spending only).
 */
export function planSpent(
	rows: { categoryId: string | null; recurringId: string | null; amount: number }[],
	reimbursements: { categoryId: string | null; amount: number }[],
	activeIds: ReadonlySet<string>
) {
	const key = (id: string | null) => id ?? '';
	const reimb = new Map<string, number>();
	for (const r of reimbursements)
		reimb.set(key(r.categoryId), (reimb.get(key(r.categoryId)) ?? 0) + r.amount);
	const all = new Map<string, number>();
	const vari = new Map<string, number>();
	for (const r of rows) {
		const k = key(r.categoryId);
		all.set(k, (all.get(k) ?? 0) + r.amount);
		if (!(r.recurringId && activeIds.has(r.recurringId)))
			vari.set(k, (vari.get(k) ?? 0) + r.amount);
	}
	const net = (m: Map<string, number>) => {
		const out = new Map<string, number>();
		for (const [k, v] of m) out.set(k, Math.max(0, v - (reimb.get(k) ?? 0)));
		return out;
	};
	const sum = (m: Map<string, number>) => [...m.values()].reduce((a, v) => a + v, 0);
	const variable = net(vari);
	const byCategory = new Map([...variable].filter(([k, v]) => k !== '' && v > 0));
	return { total: sum(net(all)), variable: sum(variable), byCategory };
}

type PlanInput<L extends { amount: number; spent: number; currency: Currency }> = {
	/** The month's income (`planIncomeInPesos`), and what the active income rules alone add up to. */
	income: number;
	plannedIncome: number;
	/** Sum of active recurring outcomes. */
	bills: number;
	/** Sum of active recurring outcomes with no payment yet this month. */
	pendingBills: number;
	savings: number;
	/** All month outcomes, including payments linked to recurring rules. */
	spent: number;
	/** Month outcomes not linked to an active recurring rule. */
	variableSpent: number;
	limits: L[];
	ym: string;
	todayYmd: string;
};

/** Totals are in plan pesos; each limit stays in its own currency (`amount` and `spent`). */
export function planSummary<L extends { amount: number; spent: number; currency: Currency }>(
	p: PlanInput<L>
) {
	const { income } = p;
	const forSpending = income - p.bills - p.savings;
	const available = income - p.savings - p.spent - p.pendingBills;
	const days = daysInMonth(p.ym);
	const elapsed = elapsedDays(p.ym, p.todayYmd);
	const elapsedShare = elapsed / days;
	// Pace is variable spending against what variable spending could reach (paid bills are already settled).
	const pace = paceOf(p.variableSpent, available + p.variableSpent, elapsedShare);
	const status: PlanStatus = available < 0 ? 'over' : pace.fast ? 'warn' : 'ok';
	const limits = p.limits.map((l) => ({ ...l, ...limitPace(l.spent, l.amount, elapsedShare) }));
	return {
		income,
		plannedIncome: p.plannedIncome,
		bills: p.bills,
		pendingBills: p.pendingBills,
		savings: p.savings,
		forSpending,
		spent: p.spent,
		variableSpent: p.variableSpent,
		available,
		elapsed,
		days,
		elapsedShare,
		status,
		limits
	};
}
