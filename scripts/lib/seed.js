// Shared by the seed scripts (scripts/seed.js, scripts/seed-test-user.js).
import { CalendarDate, fromDate, toCalendarDate, toZoned } from '@internationalized/date';
import { APP_TZ } from '../../src/lib/shared/runtime.js';
import { deleteUserData, USER_TABLES } from '../../src/lib/shared/user-data.js';

/** DATABASE_URL, or exits with an error when it is not set. */
export function requireDatabaseUrl() {
	const url = process.env.DATABASE_URL;
	if (url) return url;
	console.error('DATABASE_URL is not set');
	process.exit(1);
}

/**
 * Deterministic random helpers (mulberry32): every run with the same seed builds the same data.
 * @param {number} seed
 */
export function prng(seed) {
	const rand = () => {
		seed = (seed + 0x6d2b79f5) | 0;
		let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
	/** @param {number} min @param {number} max */
	const between = (min, max) => min + Math.floor(rand() * (max - min + 1));
	/** @template T @param {T[]} arr */
	const pick = (arr) => arr[Math.floor(rand() * arr.length)];
	return { between, pick };
}

/**
 * Midnight in the app time zone of a calendar day (movements are date-only).
 * @param {number} y @param {number} m month, 1-12 @param {number} d
 */
export const appMidnight = (y, m, d) => toZoned(new CalendarDate(y, m, d), APP_TZ).toDate();

/**
 * Midnight in the app time zone of the app-time-zone day of an instant.
 * @param {Date} at
 */
export const appDayStart = (at) => toZoned(toCalendarDate(fromDate(at, APP_TZ)), APP_TZ).toDate();

/**
 * Deletes the user's app data (accounts, categories, movements, plans, rules, imports); login, sessions,
 * connections and sync state stay (the last cascades with its account). Runs in the caller's transaction.
 * @param {import('postgres').TransactionSql} tx
 * @param {string} userId
 */
export const deleteAppData = (tx, userId) =>
	deleteUserData((q, p) => tx.unsafe(q, p), userId, {
		tables: USER_TABLES.filter((t) => t.synced !== false).map((t) => t.table)
	});
