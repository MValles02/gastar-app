import {
	toCategoryIconKey,
	toSwatchKey,
	type CategoryIconKey,
	type SwatchKey
} from '#lib/appearance.ts';
import { es } from '#lib/copy/es.ts';
import type { Currency } from '#lib/money.ts';
import { accountSummary } from '../accounts/queries';
import { memoPerRequest } from '../request-memo';
import { monthPlan, type MonthPlan } from './month-plan';

export type AlertItem = {
	id: string;
	kind: 'plan' | 'limit';
	/** Short display name: "Plan" or the category name. */
	name: string;
	/** Over the limit or the plan ('over'), or going fast ('warn'). */
	tone: 'over' | 'warn';
	/** What the alert is about: a limit (its amount) or one of the plan's three reasons. */
	reference:
		| { type: 'limit'; amount: number; currency: Currency }
		| { type: 'planAvailable' | 'planIncome' | 'planFast' };
	/** The share of the cap the alert is about (a fraction, 1.43 = 143%). */
	figure: { percent: number };
	/** App path the row opens. */
	href: string;
	/** The category's icon (limits); null when it has none. */
	icon: CategoryIconKey | null;
	/** The category's swatch (limits); null renders neutral. */
	color: SwatchKey | null;
};

type PlanSummary = MonthPlan['summary'];

/**
 * Alerts of the unified plan (a flat list), worked out from existing data (nothing is stored).
 * Most severe first ('over' before 'warn'), each by share descending. Fixed payments never alert: a pending one shows neutrally
 * on /plan ("Pendiente · día N").
 */
export const alerts = memoPerRequest('alerts', computeAlerts);

async function computeAlerts(userId: string): Promise<AlertItem[]> {
	const accounts = await accountSummary(userId);
	if (!accounts.some((a) => a.count > 0)) return [];
	const m = await monthPlan(userId);
	if (!m.hasPlan) return [];
	return [planAlert(m.summary), ...limitAlerts(m.summary)]
		.filter((a) => a !== null)
		.sort(
			(a, b) =>
				Number(b.tone === 'over') - Number(a.tone === 'over') || b.figure.percent - a.figure.percent
		);
}

function planAlert(plan: PlanSummary): AlertItem | null {
	const base = {
		id: 'plan',
		kind: 'plan',
		name: es.ui.tabs.plan,
		href: '/plan',
		icon: null,
		color: null
	} as const;
	if (plan.status === 'over') {
		const income = plan.forSpending <= 0;
		// Committed share of the cap: income when bills + savings alone exceed it, else income minus savings.
		const cap = income ? plan.income : plan.income - plan.savings;
		return {
			...base,
			tone: 'over',
			reference: { type: income ? 'planIncome' : 'planAvailable' },
			figure: { percent: cap > 0 ? (cap - plan.available) / cap : 1 }
		};
	}
	if (plan.status === 'warn')
		return {
			...base,
			tone: 'warn',
			reference: { type: 'planFast' },
			figure: { percent: plan.spentShare }
		};
	return null;
}

function limitAlerts(plan: PlanSummary): AlertItem[] {
	return plan.limits
		.filter((l) => l.over || l.fast)
		.map((l) => ({
			id: `limit-${l.categoryId}`,
			kind: 'limit',
			name: l.name,
			tone: l.over ? 'over' : 'warn',
			reference: { type: 'limit', amount: l.amount, currency: l.currency },
			figure: { percent: l.share },
			href: `/plan?limit=${l.categoryId}`,
			icon: toCategoryIconKey(l.icon),
			color: toSwatchKey(l.color)
		}));
}
