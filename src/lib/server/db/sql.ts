import { APP_TZ } from '#lib/shared/runtime.js';
import { and, eq, gte, lt, or, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';

import { financialAccounts, movements } from './schema';

/** Half-open: start inclusive, end exclusive. */
export type Range = { start: Date; end: Date };

export const dest = alias(financialAccounts, 'dest');

export const total = (col: unknown) => sql<number>`coalesce(sum(${col}), 0)`.mapWith(Number);

export const inRange = (range?: Range) =>
	range
		? and(gte(movements.occurredAt, range.start), lt(movements.occurredAt, range.end))
		: undefined;

/** Income and outcome only: transfers never count as spending or earning. */
export const isIncomeOrOutcome = or(eq(movements.type, 'income'), eq(movements.type, 'outcome'));

export const sumOfType = (type: 'income' | 'outcome') =>
	sql<number>`coalesce(sum(${movements.amount}) filter (where ${movements.type} = ${type}), 0)`.mapWith(
		Number
	);

// APP_TZ is inlined as a literal: a bound parameter makes SELECT and GROUP BY different expressions.
export const appTz = sql.raw(`'${APP_TZ}'`);

export const localMonth = sql<string>`to_char(${movements.occurredAt} at time zone ${appTz}, 'YYYY-MM')`;

export const localDate = sql<string>`to_char(${movements.occurredAt} at time zone ${appTz}, 'YYYY-MM-DD')`;

/** `plain` (#lib/text.ts) in SQL: lowercase without accents. Accents go first, so lower() never depends on the locale. */
export const plainSql = (col: unknown) =>
	sql<string>`lower(regexp_replace(normalize(${col}, NFD), '[\\u0300-\\u036f]', '', 'g'))`;

export async function exists(query: {
	limit(n: number): PromiseLike<unknown[]>;
}): Promise<boolean> {
	return (await query.limit(1)).length > 0;
}
