import {
	CalendarDate,
	endOfMonth,
	fromDate,
	parseDate,
	toCalendarDate as calendarDateOf,
	toZoned
} from '@internationalized/date';
import { APP_TZ } from '#lib/shared/runtime.js';

// The one module for day and month math in the app's time zone. Days are "YYYY-MM-DD", months "YYYY-MM".

/** "YYYY-MM" with a real month (01-12). The spending_plans month CHECK uses the same pattern. */
export const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

/** Earliest movement date. */
export const MIN_DAY = '2000-01-01';

export const dayOfMonth = (isoDay: string) => Number(isoDay.slice(8, 10));

/** A "YYYY-MM-DD" as a CalendarDate; '' or an invalid day (e.g. an echoed bad date) gives undefined. */
export function toCalendarDate(ymd: string | undefined) {
	try {
		return ymd && /^\d{4}-\d{2}-\d{2}$/.test(ymd) ? parseDate(ymd) : undefined;
	} catch {
		return undefined;
	}
}

export const calendarFloor = (min: string | undefined) =>
	toCalendarDate(min) ?? new CalendarDate(1900, 1, 1);

/** The Buenos Aires day of an instant. */
export const localDay = (d: Date) => calendarDateOf(fromDate(d, APP_TZ)).toString();

export const currentMonth = (now: Date) => localDay(now).slice(0, 7);

/** "Este mes": the first of the month to today (default: Buenos Aires today). */
export function thisMonth(today = localDay(new Date())): [string, string] {
	return [`${today.slice(0, 7)}-01`, today];
}

/** Start (00:00 Buenos Aires) of a "YYYY-MM-DD" day; null for impossible dates. */
export function dayStart(ymd: string): Date | null {
	const d = toCalendarDate(ymd);
	return d ? toZoned(d, APP_TZ).toDate() : null;
}

export const addDays = (ymd: string, days: number) => parseDate(ymd).add({ days }).toString();

export const shiftMonth = (ym: string, months: number) =>
	parseDate(`${ym}-01`).add({ months }).toString().slice(0, 7);

export const daysInMonth = (ym: string) => endOfMonth(parseDate(`${ym}-01`)).day;

/** The `n` months ending at `ym`, oldest first. */
export function lastMonths(ym: string, n: number): string[] {
	const out = [ym];
	while (out.length < n) out.unshift(shiftMonth(out[0], -1));
	return out;
}

/** Day of `ym` that counts as "today": today's day in the current month, the last day for past months, 0 for future ones. */
export function elapsedDays(ym: string, todayYmd: string): number {
	const todayYm = todayYmd.slice(0, 7);
	if (ym === todayYm) return dayOfMonth(todayYmd);
	return ym < todayYm ? daysInMonth(ym) : 0;
}

/** The month's first and last day; the current month ends today, as "Este mes" does. */
export const monthDays = (ym: string, todayYmd: string) => ({
	from: `${ym}-01`,
	to: ym === todayYmd.slice(0, 7) ? todayYmd : `${ym}-${daysInMonth(ym)}`
});

/** The month's instants, half-open. */
export const monthRange = (ym: string) => ({
	start: dayStart(`${ym}-01`)!,
	end: dayStart(`${shiftMonth(ym, 1)}-01`)!
});

/** The month's instants from day 1 to `day` inclusive (its last day when the month is shorter), half-open. */
export const monthToDate = (ym: string, day: number) => ({
	start: dayStart(`${ym}-01`)!,
	end: dayStart(addDays(`${ym}-01`, Math.min(day, daysInMonth(ym))))!
});
