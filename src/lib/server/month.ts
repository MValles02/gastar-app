import { currentMonth, lastMonths, monthRange, MONTH_RE, shiftMonth } from '#lib/dates.ts';
import { LOCALE, shortDay } from '#lib/locale.ts';
import { APP_TZ } from '#lib/shared/runtime.js';
import { HISTORY_MONTHS } from '#lib/server/constants.ts';

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function parseMonth(raw: string | null, now: Date): string {
	const current = currentMonth(now);
	return raw !== null && MONTH_RE.test(raw) ? raw : current;
}

/**
 * The `?month=YYYY-MM` of a URL, the current month when absent or malformed. `clamp`: a future
 * month reads as the current one (Reportes); otherwise any month is taken as is.
 */
export function monthParam(url: URL, opts: { clamp: boolean }, now = new Date()): string {
	const ym = parseMonth(url.searchParams.get('month'), now);
	const current = currentMonth(now);
	return opts.clamp && ym > current ? current : ym;
}

export function monthNav(ym: string, now = new Date()) {
	return {
		ym,
		label: monthLabel(ym, ym.slice(0, 4) !== currentMonth(now).slice(0, 4)),
		prev: shiftMonth(ym, -1),
		next: shiftMonth(ym, 1),
		isCurrent: ym >= currentMonth(now)
	};
}

export function lastFullMonths(ym: string) {
	const [oldest] = lastMonths(shiftMonth(ym, -1), HISTORY_MONTHS);
	return { start: monthRange(oldest).start, end: monthRange(ym).start };
}

export function monthLabel(ym: string, withYear = true): string {
	const [y, m] = ym.split('-').map(Number);
	return capitalize(
		new Intl.DateTimeFormat(LOCALE, {
			month: 'long',
			...(withYear ? { year: 'numeric' } : {}),
			timeZone: 'UTC'
		}).format(new Date(Date.UTC(y, m - 1, 1, 12)))
	);
}

/** List month header: "Noviembre 2026" (capitalized month, space, year; no "de"). */
export const monthHeading = (ym: string) => `${monthLabel(ym, false)} ${ym.slice(0, 4)}`;

/** "Ene", "Sep": capitalized first 3 letters, no dot. */
export function shortMonth(ym: string): string {
	return monthLabel(ym, false).slice(0, 3);
}

/** "mar 2027": inside a sentence. */
export const shortMonthYear = (ym: string) => `${shortMonth(ym).toLowerCase()} ${ym.slice(0, 4)}`;

const todayFmt = new Intl.DateTimeFormat(LOCALE, {
	weekday: 'long',
	day: 'numeric',
	month: 'long',
	timeZone: APP_TZ
});

/** The header's date, e.g. "sábado, 15 de noviembre". */
export const todayLabel = (now: Date) => todayFmt.format(now);

export function dateLabel(d: Date): string {
	return shortDay(d, new Date(), { weekday: true });
}

/**
 * "Hoy", "Ayer" or e.g. "mié 23 sep" (year added when not todayYmd's year).
 */
export function dayHeading(ymd: string, todayYmd: string): string {
	return shortDay(ymd, new Date(`${todayYmd}T12:00:00-03:00`), { weekday: true, relative: true });
}
