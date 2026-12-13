import { and, eq, type AnyColumn, type SQL } from 'drizzle-orm';
import type { SelectedFields } from 'drizzle-orm/pg-core';
import { db, type DbExecutor } from './db';
import { financialAccounts, movements } from './db/schema';
import { dest } from './db/sql';

/** The single ownership check for accounts (and, through them, movements). Accepts an alias. */
export function canAccessAccount(
	userId: string,
	account: { ownerId: AnyColumn } = financialAccounts
): SQL {
	return eq(account.ownerId, userId);
}

/** Join condition for a movement's destination account (the `dest` alias), only when the user owns it. */
export function ownedDestination(userId: string): SQL {
	return and(eq(movements.destinationAccountId, dest.id), canAccessAccount(userId, dest))!;
}

/** Spread into `values()` to set an account's owner. */
export function ownedBy(userId: string) {
	return { ownerId: userId };
}

/**
 * The single ownership check for movements, as the join condition of their origin account
 * (`financialAccounts`): the movement and that account must both be the user's. Being part of the
 * inner join, a later `.where()` cannot drop it. Queries from `movements` start at `ownedMovements`;
 * others (from import items) inner-join `financialAccounts` on it.
 */
export function ownedOrigin(userId: string): SQL {
	return and(
		eq(movements.accountId, financialAccounts.id),
		eq(movements.userId, userId),
		canAccessAccount(userId)
	)!;
}

/** The base of every movement query: `select(fields)` over the user's movements, origin account joined. */
export function ownedMovements<T extends SelectedFields>(
	userId: string,
	fields: T,
	executor: DbExecutor = db
) {
	return executor.select(fields).from(movements).innerJoin(financialAccounts, ownedOrigin(userId));
}

/** For updates and deletes: `inArray(movements.id, ownedMovementIds(userId))`. */
export const ownedMovementIds = (userId: string) => ownedMovements(userId, { id: movements.id });

/** The single path for bulk operations over every movement a user owns (account deletion). */
export function allMovementsOf(userId: string): SQL {
	return eq(movements.userId, userId);
}

/**
 * The single ownership check for every other user-owned table (categories, recurring rules, plans,
 * Mercado Pago and Banco Galicia rows). Category limits are reached only by joining their plan.
 */
export function canAccessOwn(userId: string, table: { userId: AnyColumn }): SQL {
	return eq(table.userId, userId);
}

/** Spread into `values()` to set the owner of a `canAccessOwn` table. */
export function userOwned(userId: string) {
	return { userId };
}
