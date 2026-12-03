/** UI locale for every number and date shown to the user (docs/scope.md). */
export const LOCALE = 'es-AR';

import { APP_TZ } from '#lib/shared/runtime.js';

/** The app's one time zone: days, months and "today" are Buenos Aires time. */
export { APP_TZ };

const PERCENT = new Intl.NumberFormat(LOCALE, { style: 'percent' });

/** 0.125 -> "13 %" style percent text (whole percent, es-AR). */
export const formatPercent = (ratio: number) => PERCENT.format(ratio);

/** Percent x 100 as plain es-AR text, no "%" and no grouping: 1250 -> "12,5", 1000 -> "10". */
export const formatPercentInput = (p: number) =>
	(p / 100).toLocaleString(LOCALE, { maximumFractionDigits: 2, useGrouping: false });

/** Long name of the current month in Buenos Aires, e.g. "marzo". */
export const currentMonthName = () =>
	new Date().toLocaleString(LOCALE, {
		month: 'long',
		timeZone: APP_TZ
	});

const DAY_FMT = new Intl.DateTimeFormat(LOCALE, {
	weekday: 'short',
	day: 'numeric',
	month: 'short',
	year: 'numeric',
	timeZone: APP_TZ
});
const YMD_FMT = new Intl.DateTimeFormat('en-CA', { timeZone: APP_TZ });
const DAY_MS = 86_400_000;

/**
 * The one short day format: "Hoy"/"Ayer" (`relative`), else "[lun ]1 dic[ 2025]" (weekday on
 * request, year only when not `now`'s year). `day` is a Date (Buenos Aires day) or 'YYYY-MM-DD'.
 */
export function shortDay(
	day: Date | string,
	now: Date,
	opts: { weekday?: boolean; relative?: boolean } = {}
): string {
	const ymd = typeof day === 'string' ? day : YMD_FMT.format(day);
	const todayYmd = YMD_FMT.format(now);
	if (opts.relative) {
		if (ymd === todayYmd) return 'Hoy';
		const at = (s: string) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
		if (at(todayYmd) - at(ymd) === DAY_MS) return 'Ayer';
	}
	// Noon in Buenos Aires terms: -03:00 never crosses a day boundary at 12:00.
	const parts = Object.fromEntries(
		DAY_FMT.formatToParts(new Date(`${ymd}T12:00:00-03:00`)).map((p) => [p.type, p.value])
	);
	const strip = (s: string) => s.replace('.', '').toLowerCase();
	return [
		opts.weekday ? strip(parts.weekday) : null,
		parts.day,
		strip(parts.month),
		ymd.slice(0, 4) === todayYmd.slice(0, 4) ? null : parts.year
	]
		.filter(Boolean)
		.join(' ');
}
