import {
	dayOfMonth,
	daysInMonth,
	lastMonths,
	localDay,
	monthRange,
	monthToDate,
	shiftMonth
} from '#lib/dates.ts';
import type { Currency } from '#lib/money.ts';
import { REPORTS_FLOW_MONTHS } from '#lib/server/constants.ts';
import { hasAnyAccount } from '../accounts/queries';
import { categorySums, monthlyFlows, variableOutcome } from './queries';
import { monthLabel, shortMonth } from '../month';
import { categorySlices } from '../categories/spending';

/**
 * Variable spending of `ym` against the month before: up to the same day while `ym` is the current month
 * (movements dated later are left out), whole months once it is closed. Null with nothing to compare to.
 */
async function comparePrevious(userId: string, currency: Currency, ym: string, now: Date) {
	const today = localDay(now);
	const day = ym === today.slice(0, 7) ? dayOfMonth(today) : null;
	const prev = shiftMonth(ym, -1);
	const range = (m: string) => (day === null ? monthRange(m) : monthToDate(m, day));
	const [current, previous] = await Promise.all([
		variableOutcome(userId, currency, range(ym)),
		variableOutcome(userId, currency, range(prev))
	]);
	if (previous === 0) return null;
	return {
		diff: current - previous,
		/** The last day compared in the previous month; null when both months are whole. */
		day: day === null ? null : Math.min(day, daysInMonth(prev)),
		month: (day === null ? monthLabel(prev, false) : shortMonth(prev)).toLowerCase()
	};
}

/** The reports page data for one currency and month (everything but `currency` and `nav`). */
export async function reportView(userId: string, currency: Currency, ym: string, now: Date) {
	const months = lastMonths(ym, REPORTS_FLOW_MONTHS);
	const range = monthRange(ym);
	const [anyAccount, flows, cats, comparison] = await Promise.all([
		hasAnyAccount(userId, currency),
		monthlyFlows(userId, currency, { start: monthRange(months[0]).start, end: range.end }),
		categorySums(userId, currency, range),
		comparePrevious(userId, currency, ym, now)
	]);
	if (!anyAccount) return { hasCurrency: false as const };

	const bars = months.map((m) => {
		const f = flows.find((x) => x.month === m);
		return {
			ym: m,
			label: shortMonth(m),
			income: f?.income ?? 0,
			outcome: f?.outcome ?? 0
		};
	});
	const month = bars[bars.length - 1];

	return {
		hasCurrency: true as const,
		bars,
		income: month.income,
		outcome: month.outcome,
		net: month.income - month.outcome,
		comparison,
		slices: categorySlices(cats)
	};
}
