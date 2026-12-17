/** UI locale for every number and date shown to the user (docs/features.md, "Formatting"). */
export const LOCALE = 'es-AR';

import { addDays, localDay } from '#lib/dates.ts';
import { es } from '#lib/copy/es.ts';
import { APP_TZ } from '#lib/shared/runtime.js';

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
	timeZone: 'UTC'
});

/**
 * The one short day format: "Hoy"/"Ayer" (`relative`), else "[lun ]1 dic[ 2025]" (weekday on
 * request, year only when not `now`'s year). `day` is a Date (Buenos Aires day) or 'YYYY-MM-DD'.
 */
export function shortDay(
	day: Date | string,
	now: Date,
	opts: { weekday?: boolean; relative?: boolean } = {}
): string {
	const ymd = typeof day === 'string' ? day : localDay(day);
	const todayYmd = localDay(now);
	if (opts.relative) {
		if (ymd === todayYmd) return es.ui.date.today;
		if (addDays(ymd, 1) === todayYmd) return es.ui.date.yesterday;
	}
	// ymd is already the Buenos Aires day: format its UTC noon in UTC.
	const parts = Object.fromEntries(
		DAY_FMT.formatToParts(new Date(`${ymd}T12:00:00Z`)).map((p) => [p.type, p.value])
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
