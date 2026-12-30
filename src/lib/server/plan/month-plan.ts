import { currentMonth, localDay, monthRange } from '#lib/dates.ts';
import { toCategoryIconKey, toSwatchKey } from '#lib/appearance.ts';
import { DESCRIPTION_MAX_LENGTH } from '#lib/constants.ts';
import { shortDay } from '#lib/locale.ts';
import { CURRENCIES, formatAmountInput, roundToStep, type Currency } from '#lib/money.ts';
import { MAX_DAY_OF_MONTH } from '#lib/constants.ts';
import {
	dueLabel,
	inactiveReason,
	effectiveSavings,
	isRecurringActive,
	PLAN_CURRENCY,
	planPill
} from '#lib/plan.ts';
import { listAccounts } from '../accounts/queries';
import { listCategories } from '../categories/queries';
import { memoPerRequest } from '../request-memo';
import { HISTORY_MONTHS, SUGGESTION_MAX_CHANGE, UPCOMING_MONTHS } from '#lib/server/constants.ts';
import { lastFullMonths, monthHeading, monthLabel, shortMonthYear } from '../month';
import {
	listRecurring,
	paidRecurring,
	recurringCandidates,
	type RecurringRule
} from '../recurring/queries';
import {
	activeTotal,
	convertTo,
	isCurrentPlan,
	planIncomeInPesos,
	planSpent,
	planSummary,
	recurringStatus,
	toPlanCurrency
} from './summary';
import {
	currentPlanLimits,
	getPlan,
	latestTransferRate,
	monthIncomes,
	monthOutcomes,
	monthOutcomesByDay,
	monthReimbursements,
	monthReimbursementsByDay,
	planLimits
} from './queries';
import { requireLimit, requirePlan } from './guard';
import { projectMonths } from './projection';

/**
 * The month's plan (always in pesos, USD items converted at the plan rate), computed once for everything
 * that shows it (plan, home, alerts, wizard).
 * Server-only: it carries the rules and paid ids, so it never goes to a page as is (`planView` is the client-safe part).
 * Shared by the loads of one request; never call it from a form action.
 * `summary` is always computed: without a plan it has no savings and no limits (`plan` is null then).
 */
export const monthPlan = memoPerRequest('plan', computeMonthPlan);

export type MonthPlan = Awaited<ReturnType<typeof computeMonthPlan>>;

async function computeMonthPlan(userId: string) {
	const now = new Date();
	const ym = currentMonth(now);
	const today = localDay(now);
	const [rules, [plan], rows, reimbRows, incomes, limitRows, paid, transfer] = await Promise.all([
		listRecurring(userId),
		getPlan(userId),
		monthOutcomes(userId, monthRange(ym)),
		monthReimbursements(userId, monthRange(ym)),
		monthIncomes(userId, monthRange(ym)),
		currentPlanLimits(userId),
		paidRecurring(userId, monthRange(ym)),
		latestTransferRate(userId)
	]);
	const rate = transfer?.rate ?? null;
	const active = rules.filter(isRecurringActive);
	const activeIds = new Set(active.map((r) => r.id));
	const paidIds = new Set(paid.map((p) => p.recurringId));
	const current = plan && isCurrentPlan(plan, ym) ? plan : null;

	// Each figure is summed per currency first and converted once (null = USD without a rate, left out).
	const perCurrency = CURRENCIES.map((cur) => {
		const own = active.filter((r) => r.currency === cur);
		return {
			cur,
			bills: activeTotal(own, 'outcome'),
			pendingBills: own
				.filter((r) => r.type === 'outcome' && !paidIds.has(r.id))
				.reduce((a, r) => a + r.amount, 0),
			spent: planSpent(
				rows.filter((r) => r.currency === cur),
				reimbRows.filter((r) => r.currency === cur),
				activeIds
			)
		};
	});
	const toPesos = (pick: (p: (typeof perCurrency)[number]) => number) =>
		perCurrency.reduce((a, p) => a + (toPlanCurrency(pick(p), p.cur, rate) ?? 0), 0);
	const { income, planned } = planIncomeInPesos(rules, incomes, rate);

	// A limit's spending: its own currency plus the other one converted into it (left out without a rate).
	const limits = (current ? limitRows : []).map((l) => {
		let spent = 0;
		for (const p of perCurrency) {
			const x = p.spent.byCategory.get(l.categoryId) ?? 0;
			spent += convertTo(x, p.cur, l.currency, rate) ?? 0;
		}
		return { ...l, spent };
	});

	const summary = planSummary({
		income,
		plannedIncome: planned,
		bills: toPesos((p) => p.bills),
		pendingBills: toPesos((p) => p.pendingBills),
		savings: current ? effectiveSavings(current, income) : 0,
		spent: toPesos((p) => p.spent.total),
		variableSpent: toPesos((p) => p.spent.variable),
		limits,
		ym,
		todayYmd: today
	});
	const usdItems =
		active.some((r) => r.currency === 'USD') ||
		rows.some((r) => r.currency === 'USD') ||
		incomes.some((r) => r.currency === 'USD') ||
		limits.some((l) => l.currency === 'USD');
	return {
		ym,
		rules,
		active,
		paidIds,
		rate,
		/** When the operation that set `rate` happened. */
		rateAt: transfer?.occurredAt ?? null,
		/** USD items exist but there is no rate to convert them: they stay out of the pesos totals. */
		missingRate: rate === null && usdItems,
		/** The plan in force this month; null without one. */
		plan: current,
		/** Month of an ended one-month plan, if that is what the user has. */
		endedMonth: plan && !current ? plan.month : null,
		summary
	};
}

/**
 * Variable spending (outside active rules, plan pesos) by day of the month against an even pace of the
 * month's budget; null without a plan or a budget. `points[d]` is the running total at the end of day d.
 */
export async function planPace(userId: string) {
	const m = await monthPlan(userId);
	if (!m.plan) return null;
	const s = m.summary;
	const budget = s.available + s.variableSpent;
	if (budget <= 0) return null;

	const activeIds = new Set(m.active.map((r) => r.id));
	const range = monthRange(m.ym);
	const [rows, reimbRows] = await Promise.all([
		monthOutcomesByDay(userId, range),
		monthReimbursementsByDay(userId, range)
	]);
	// Per currency and category: daily variable outcomes and reimbursements. Each day's running total is
	// the sum over categories of max(0, outcomes - reimbursements so far), converted once per currency, so
	// the last point equals `variableSpent`.
	const n = s.elapsed + 1;
	const perCat = new Map<string, { cur: Currency; out: number[]; reimb: number[] }>();
	const slot = (cur: Currency, cat: string | null) => {
		const k = `${cur}|${cat ?? ''}`;
		if (!perCat.has(k))
			perCat.set(k, {
				cur,
				out: new Array<number>(n).fill(0),
				reimb: new Array<number>(n).fill(0)
			});
		return perCat.get(k)!;
	};
	const dayOf = (day: string) => Math.min(Number(day.slice(8)), s.elapsed);
	for (const r of rows) {
		if (r.recurringId && activeIds.has(r.recurringId)) continue;
		slot(r.currency, r.categoryId).out[dayOf(r.day)] += r.amount;
	}
	for (const r of reimbRows) slot(r.currency, r.categoryId).reimb[dayOf(r.day)] += r.amount;
	const perCur = new Map<Currency, number[]>(
		CURRENCIES.map((cur) => [cur, new Array<number>(n).fill(0)])
	);
	for (const { cur, out, reimb } of perCat.values()) {
		let o = 0;
		let b = 0;
		const run = perCur.get(cur)!;
		for (let d = 0; d < n; d++) {
			o += out[d];
			b += reimb[d];
			run[d] += Math.max(0, o - b);
		}
	}
	const points = Array.from({ length: n }, () => 0);
	for (const [cur, run] of perCur)
		run.forEach((v, d) => (points[d] += toPlanCurrency(v, cur, m.rate) ?? 0));

	const idealToday = Math.round((budget * s.elapsed) / s.days);
	const diff = idealToday - points[s.elapsed];
	// Behind the ideal pace is fine; ahead of it warns, and is bad once nothing is left.
	const tone: 'ok' | 'bad' | 'warning' = diff >= 0 ? 'ok' : s.available < 0 ? 'bad' : 'warning';
	return { days: s.days, today: s.elapsed, budget, points, idealToday, tone };
}

/** This month's fixed payments in `currency` (never converted): their total and what is paid so far. */
export async function upcomingBills(userId: string, currency: Currency) {
	const m = await monthPlan(userId);
	const rules = m.active.filter((r) => r.type === 'outcome' && r.currency === currency);
	if (rules.length === 0) return null;
	return {
		total: rules.reduce((a, r) => a + r.amount, 0),
		paid: rules.filter((r) => m.paidIds.has(r.id)).reduce((a, r) => a + r.amount, 0)
	};
}

/** The plan summary; `summary` is null when there is no plan for the current month. */
export async function planView(userId: string) {
	const m = await monthPlan(userId);
	const summary = m.plan ? m.summary : null;
	return {
		monthName: monthLabel(m.ym, false).toLowerCase(),
		summary,
		pill: summary && planPill(summary.status, summary.limits),
		endedMonthName: m.endedMonth ? monthLabel(m.endedMonth, false).toLowerCase() : null,
		missingRate: m.missingRate,
		rate: m.rate,
		rateDate: m.rateAt && shortDay(m.rateAt, new Date())
	};
}

/** The months after this one at today's amounts (`projectMonths`); empty without a plan or an active rule. */
export async function upcomingMonths(userId: string) {
	const { plan, active, rate, ym } = await monthPlan(userId);
	if (!plan || active.length === 0) return [];
	return projectMonths({ rules: active, plan, rate, ym, n: UPCOMING_MONTHS }).map((m) => ({
		...m,
		// The year only when it is not the current one.
		label: m.ym.slice(0, 4) === ym.slice(0, 4) ? monthLabel(m.ym, false) : monthHeading(m.ym)
	}));
}

/** The fields every rule row on /plan shows; `converted` is the amount in plan pesos for USD rules (null: ARS rule or no rate). */
const ruleRow = (r: RecurringRule, rate: number | null) => ({
	id: r.id,
	type: r.type,
	description: r.description,
	amount: r.amount,
	currency: r.currency,
	converted: r.currency === PLAN_CURRENCY ? null : toPlanCurrency(r.amount, r.currency, rate),
	accountName: r.accountName,
	day: r.dayOfMonth,
	categoryIcon: toCategoryIconKey(r.categoryIcon),
	categoryColor: toSwatchKey(r.categoryColor)
});

export async function recurringLists(userId: string) {
	const m = await monthPlan(userId);
	const active = m.active.map((r) => {
		const s = recurringStatus(r.dayOfMonth, m.paidIds.has(r.id), m.ym);
		return {
			...ruleRow(r, m.rate),
			status: s.status,
			label: dueLabel(s, r.type),
			/** An installment rule's last month, e.g. "mar 2027". */
			until: r.endsMonth && shortMonthYear(r.endsMonth)
		};
	});
	return {
		incomes: active.filter((r) => r.type === 'income'),
		outcomes: active.filter((r) => r.type === 'outcome'),
		inactive: m.rules
			.filter((r) => !isRecurringActive(r))
			.map((r) => ({ ...ruleRow(r, m.rate), reason: inactiveReason(r)! }))
	};
}

/** An active rule's due state this month. Queries fresh, so form actions can use it. */
export async function ruleDueThisMonth(userId: string, rule: RecurringRule) {
	const now = new Date();
	const ym = currentMonth(now);
	const paid = (await paidRecurring(userId, monthRange(ym))).some((p) => p.recurringId === rule.id);
	const s = recurringStatus(rule.dayOfMonth, paid, ym);
	return { status: s.status, label: dueLabel(s, rule.type) };
}

/** Each month's amount is within `SUGGESTION_MAX_CHANGE` percent of the month before: raises pass, day-to-day spending does not. */
const isSteady = (amounts: number[]) =>
	amounts.every(
		(a, i) =>
			i === 0 || Math.abs(a - amounts[i - 1]) * 100 <= amounts[i - 1] * SUGGESTION_MAX_CHANGE
	);

/**
 * Outcomes that repeat once a month for a steady amount and have no rule yet, as pre-filled values for a new rule. `id` is
 * the group's latest movement, an opaque handle (the /plan/recurring/new link carries it, not the data).
 */
export async function recurringSuggestions(userId: string) {
	const [accounts, categories, rules, candidates] = await Promise.all([
		listAccounts(userId),
		listCategories(userId),
		listRecurring(userId),
		recurringCandidates(userId, lastFullMonths(currentMonth(new Date())))
	]);
	// Inactive rules count too: a deactivated rule is not suggested again.
	const ruleNames = new Set(rules.map((r) => `${r.type}|${r.description.trim().toLowerCase()}`));
	return candidates
		.filter((c) => isSteady(c.amounts))
		.map((c) => ({ ...c, description: c.description.slice(0, DESCRIPTION_MAX_LENGTH) }))
		.filter((c) => c.categoryId && !ruleNames.has(`outcome|${c.description.trim().toLowerCase()}`))
		.map((c) => ({
			id: c.id,
			description: c.description,
			currency: c.currency,
			// Averages are not always whole; ARS rules are whole pesos.
			amount: roundToStep(c.amounts.reduce((a, n) => a + n, 0) / c.amounts.length, c.currency),
			dayOfMonth: Math.min(Math.max(c.dayOfMonth, 1), MAX_DAY_OF_MONTH),
			accountId: c.accountId,
			categoryId: c.categoryId!,
			accountName: accounts.find((a) => a.id === c.accountId)?.name ?? '',
			categoryKind: categories.find((k) => k.id === c.categoryId)?.kind,
			categoryName: categories.find((k) => k.id === c.categoryId)?.name ?? ''
		}))
		.filter((c) => c.amount > 0 && c.accountName && c.categoryName)
		.filter((c) => !c.categoryKind || c.categoryKind === 'outcome')
		.sort((a, b) => a.description.localeCompare(b.description));
}

const monthlyAverage = (total: number) =>
	Math.floor((total + 50 * HISTORY_MONTHS) / (100 * HISTORY_MONTHS)) * 100;

/** Suggested limit per category and currency: monthly average of spending outside active rules over the last full months (reimbursements are netted over the whole range, not per month). */
async function limitSuggestions(userId: string): Promise<Map<string, Record<Currency, number>>> {
	const range = lastFullMonths(currentMonth(new Date()));
	const [rules, rows, reimbRows] = await Promise.all([
		listRecurring(userId),
		monthOutcomes(userId, range),
		monthReimbursements(userId, range)
	]);
	const activeIds = new Set(rules.filter(isRecurringActive).map((r) => r.id));
	const out = new Map<string, Record<Currency, number>>();
	for (const cur of CURRENCIES) {
		const spent = planSpent(
			rows.filter((r) => r.currency === cur),
			reimbRows.filter((r) => r.currency === cur),
			activeIds
		);
		for (const [id, total] of spent.byCategory) {
			const entry = out.get(id) ?? { ARS: 0, USD: 0 };
			entry[cur] = monthlyAverage(total);
			out.set(id, entry);
		}
	}
	return out;
}

export async function limitCandidates(userId: string, planId: string | null) {
	const [categories, limits] = await Promise.all([
		listCategories(userId),
		planId ? planLimits(userId, planId) : []
	]);
	const limited = new Set(limits.map((l) => l.categoryId));
	return categories.filter((c) => c.kind !== 'income' && !limited.has(c.id));
}

/** Limit candidates with their suggested monthly limit per currency. */
export async function limitOptions(userId: string, planId: string | null) {
	const [candidates, suggestions] = await Promise.all([
		limitCandidates(userId, planId),
		limitSuggestions(userId)
	]);
	return candidates.map((c) => ({ ...c, suggested: suggestions.get(c.id) ?? { ARS: 0, USD: 0 } }));
}

export async function limitView(userId: string, categoryId: string) {
	const plan = await requirePlan(userId);
	const limit = await requireLimit(userId, plan.id, categoryId);
	const [suggestions, view] = await Promise.all([limitSuggestions(userId), planView(userId)]);
	return {
		progress: view.summary?.limits.find((l) => l.categoryId === limit.categoryId),
		elapsedShare: view.summary?.elapsedShare ?? 0,
		currency: limit.currency,
		category: {
			id: limit.categoryId,
			name: limit.name,
			icon: toCategoryIconKey(limit.icon) ?? ('categories' as const),
			color: toSwatchKey(limit.color)
		},
		amount: formatAmountInput(limit.amount, limit.currency),
		suggested: suggestions.get(limit.categoryId)?.[limit.currency] ?? 0
	};
}
