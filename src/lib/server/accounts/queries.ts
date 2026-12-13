import type { Currency } from '#lib/money.ts';
import { accountLook } from '#lib/appearance.ts';
import { and, asc, eq, ilike, isNull, notExists, or, sql } from 'drizzle-orm';
import { db } from '../db';
import { financialAccounts, movements } from '../db/schema';
import { dest, exists, inRange, total, type Range } from '../db/sql';
import { hasAccounts, totalBalance } from './balance';
import { canAccessAccount, ownedBy, ownedDestination, ownedMovements } from '../access';
import { memoPerRequest } from '../request-memo';
import type { AccountData } from './form';
import { escapeLike } from '../db/util';

const ownedAccount = (userId: string, id: string) =>
	and(eq(financialAccounts.id, id), canAccessAccount(userId));
const returningId = { id: financialAccounts.id };
/** A movement that leaves from or arrives at the `financialAccounts` row in scope. */
const referencesAccount = or(
	eq(movements.accountId, financialAccounts.id),
	eq(movements.destinationAccountId, financialAccounts.id)
);

// No archived filter: archived accounts still count toward the total balance.
/** Per currency: account count and initial balances. Loads only (shared per request, see `memoPerRequest`). */
export const accountSummary = memoPerRequest('accounts', (userId: string) =>
	db
		.select({
			currency: financialAccounts.currency,
			count: sql<number>`count(*)`.mapWith(Number),
			initial: total(financialAccounts.initialBalance)
		})
		.from(financialAccounts)
		.where(canAccessAccount(userId))
		.groupBy(financialAccounts.currency)
);

export async function hasAnyAccount(userId: string, currency?: Currency) {
	return hasAccounts(await accountSummary(userId), currency);
}

export const accountOption = (a: {
	id: string;
	name: string;
	icon: string | null;
	color: string | null;
}) => ({ id: a.id, name: a.name, ...accountLook(a) });

export function listAccounts(
	userId: string,
	opts: { q?: string; currency?: Currency; archived?: boolean } = {}
) {
	return db
		.select()
		.from(financialAccounts)
		.where(
			and(
				canAccessAccount(userId),
				opts.archived ? undefined : isNull(financialAccounts.archivedAt),
				opts.currency ? eq(financialAccounts.currency, opts.currency) : undefined,
				opts.q ? ilike(financialAccounts.name, `%${escapeLike(opts.q)}%`) : undefined
			)
		)
		.orderBy(asc(financialAccounts.name));
}

export function getAccount(userId: string, id: string) {
	return db.select().from(financialAccounts).where(ownedAccount(userId, id)).limit(1);
}

export function accountOriginSums(
	userId: string,
	opts: { id?: string; currency?: Currency; range?: Range } = {}
) {
	return ownedMovements(userId, {
		accountId: movements.accountId,
		type: movements.type,
		amount: total(movements.amount)
	})
		.where(
			and(
				opts.id ? eq(movements.accountId, opts.id) : undefined,
				opts.currency ? eq(financialAccounts.currency, opts.currency) : undefined,
				inRange(opts.range)
			)
		)
		.groupBy(movements.accountId, movements.type);
}

function accountTransfersIn(userId: string, id?: string) {
	return ownedMovements(userId, {
		accountId: movements.destinationAccountId,
		amount: total(movements.destinationAmount)
	})
		.innerJoin(dest, ownedDestination(userId))
		.where(and(id ? eq(movements.destinationAccountId, id) : undefined))
		.groupBy(movements.destinationAccountId);
}

/**
 * The user's accounts (`id`: just that one; else `listAccounts` with `opts`), each with its balance:
 * the same formula as the dashboard total, over all its movements.
 */
export async function accountsWithBalances(
	userId: string,
	opts: { id?: string } & Parameters<typeof listAccounts>[1] = {}
) {
	const [accounts, sums, ins] = await Promise.all([
		opts.id ? getAccount(userId, opts.id) : listAccounts(userId, opts),
		accountOriginSums(userId, { id: opts.id }),
		accountTransfersIn(userId, opts.id)
	]);
	return accounts.map((a) => ({
		...a,
		balance: totalBalance(
			a.initialBalance,
			sums.filter((s) => s.accountId === a.id),
			ins.filter((t) => t.accountId === a.id).reduce((n, t) => n + t.amount, 0)
		)
	}));
}

export function isAccountReferenced(userId: string, id: string) {
	return exists(
		db
			.select({ id: movements.id })
			.from(movements)
			.innerJoin(financialAccounts, referencesAccount)
			.where(ownedAccount(userId, id))
	);
}

export function createAccount(userId: string, data: AccountData & { currency: Currency }) {
	return db
		.insert(financialAccounts)
		.values({ ...data, ...ownedBy(userId) })
		.returning(returningId);
}

/**
 * When `data.currency` differs from the stored one, the UPDATE only matches if no movement
 * references the account, so a concurrent movement insert cannot slip past the lock.
 * 0 returned rows means not found, not owned, or currency locked.
 */
export function updateAccount(userId: string, id: string, data: AccountData) {
	const lock = data.currency
		? or(
				eq(financialAccounts.currency, data.currency),
				notExists(db.select({ id: movements.id }).from(movements).where(referencesAccount))
			)
		: undefined;
	return db
		.update(financialAccounts)
		.set(data)
		.where(and(ownedAccount(userId, id), lock))
		.returning(returningId);
}

export function deleteAccount(userId: string, id: string) {
	return db.delete(financialAccounts).where(ownedAccount(userId, id)).returning(returningId);
}

export function setArchived(userId: string, id: string, at: Date | null) {
	return db
		.update(financialAccounts)
		.set({ archivedAt: at })
		.where(ownedAccount(userId, id))
		.returning(returningId);
}
