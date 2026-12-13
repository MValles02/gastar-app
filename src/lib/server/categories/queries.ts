import { and, asc, count, desc, eq, ilike, isNull, ne, or, sql } from 'drizzle-orm';
import { db } from '../db';
import { categories, financialAccounts, movements } from '../db/schema';
import { canAccessOwn, ownedMovements, userOwned } from '../access';
import { PG_UNIQUE_VIOLATION, pgErrorCode } from '../db/errors';
import { escapeLike } from '../db/util';
import { exists, inRange, isIncomeOrOutcome, sumOfType, type Range } from '../db/sql';
import type { CategoryData } from './form';
import { kindFits, type CategoryKind } from '#lib/movement.ts';

/** Not archived. */
export const activeCategory = isNull(categories.archivedAt);

/** The joined category's fields on a movement or rule row (all null when a left join finds none). */
export const categoryFields = {
	categoryName: categories.name,
	categoryColor: categories.color,
	categoryIcon: categories.icon,
	categoryArchivedAt: categories.archivedAt
};

export function listCategories(
	userId: string,
	opts: { q?: string; archived?: boolean; kind?: 'income' | 'outcome'; byUsage?: boolean } = {}
) {
	return db
		.select()
		.from(categories)
		.where(
			and(
				canAccessOwn(userId, categories),
				opts.archived ? undefined : activeCategory,
				opts.kind ? or(eq(categories.kind, opts.kind), isNull(categories.kind)) : undefined,
				opts.q ? ilike(categories.name, `%${escapeLike(opts.q)}%`) : undefined
			)
		)
		.orderBy(...(opts.byUsage ? [desc(usageCount(userId))] : []), asc(categories.name));
}

/** The user's movements in the outer query's category (a correlated count, for picker ordering). */
function usageCount(userId: string) {
	return sql`(${ownedMovements(userId, { n: count() }).where(
		eq(movements.categoryId, categories.id)
	)})`;
}

/** Includes archived categories. */
export function hasAnyCategory(userId: string) {
	return db
		.select({ id: categories.id })
		.from(categories)
		.where(canAccessOwn(userId, categories))
		.limit(1);
}

export function getCategory(userId: string, id: string) {
	return db
		.select()
		.from(categories)
		.where(and(eq(categories.id, id), canAccessOwn(userId, categories)))
		.limit(1);
}

export function isCategoryReferenced(userId: string, id: string) {
	return exists(
		db
			.select({ id: movements.id })
			.from(movements)
			.innerJoin(categories, eq(movements.categoryId, categories.id))
			.where(and(eq(categories.id, id), canAccessOwn(userId, categories)))
	);
}

function categoryNameTaken(userId: string, name: string, exceptId?: string) {
	return db
		.select({ id: categories.id })
		.from(categories)
		.where(
			and(
				canAccessOwn(userId, categories),
				sql`lower(${categories.name}) = lower(${name})`,
				exceptId ? ne(categories.id, exceptId) : undefined
			)
		)
		.limit(1);
}

/**
 * Runs `write` unless another of the user's categories already has this name (case-insensitive).
 * The unique index still catches a concurrent write that lands between the check and `write`.
 * Returns null when the name is taken.
 */
export async function writeIfNameFree<T>(
	userId: string,
	name: string,
	write: () => Promise<T>,
	exceptId?: string
): Promise<T | null> {
	if ((await categoryNameTaken(userId, name, exceptId)).length > 0) return null;
	try {
		return await write();
	} catch (e) {
		if (pgErrorCode(e) === PG_UNIQUE_VIOLATION) return null;
		throw e;
	}
}

/** Join condition for `categories` on owned movements: income/outcome movements in the user's own categories. */
export function categorizedFlow(userId: string) {
	return and(
		eq(movements.categoryId, categories.id),
		canAccessOwn(userId, categories),
		isIncomeOrOutcome
	);
}

export function categoryMonthNet(userId: string, id: string, range: Range) {
	return ownedMovements(userId, {
		currency: financialAccounts.currency,
		outcome: sumOfType('outcome'),
		income: sumOfType('income')
	})
		.innerJoin(categories, categorizedFlow(userId))
		.where(and(eq(categories.id, id), inRange(range)))
		.groupBy(financialAccounts.currency);
}

/** Income and outcome totals per category and currency for a range, never summed across currencies. */
export function categoryMonthTotals(userId: string, range: Range) {
	return ownedMovements(userId, {
		categoryId: movements.categoryId,
		currency: financialAccounts.currency,
		outcome: sumOfType('outcome'),
		income: sumOfType('income')
	})
		.innerJoin(categories, categorizedFlow(userId))
		.where(inRange(range))
		.groupBy(movements.categoryId, financialAccounts.currency);
}

export function categoryMovementTypes(userId: string, id: string) {
	return ownedMovements(userId, { type: movements.type })
		.innerJoin(categories, categorizedFlow(userId))
		.where(eq(categories.id, id))
		.groupBy(movements.type);
}

/** Whether a kind is allowed for the category: only when every one of its movements fits it. */
export async function kindLock(userId: string, id: string) {
	const types = (await categoryMovementTypes(userId, id)).map((r) => r.type);
	return (kind: CategoryKind | null) => types.every((t) => kindFits(kind, t));
}

export function createCategory(userId: string, data: CategoryData) {
	return db
		.insert(categories)
		.values({ ...data, ...userOwned(userId) })
		.returning({ id: categories.id });
}

/**
 * Updates a category; when the kind changes it locks the category row (FOR UPDATE) and checks
 * every movement fits the new kind, in one transaction. A movement save that is still uncommitted
 * holds a KEY SHARE lock on the category row (through the FK), which makes the FOR UPDATE wait for
 * it, so the check sees that movement. A save that read the old kind before the update and inserts
 * after it commits is not covered. Returns 'kind-locked' when a movement does not fit.
 */
export function updateCategoryChecked(
	userId: string,
	id: string,
	data: CategoryData,
	kindChanged: boolean
) {
	return db.transaction(async (tx) => {
		if (kindChanged) {
			await tx
				.select({ id: categories.id })
				.from(categories)
				.where(and(eq(categories.id, id), canAccessOwn(userId, categories)))
				.for('update');
			// The category row is locked and owned, so its movements are filtered by category alone.
			const types = (
				await tx
					.selectDistinct({ type: movements.type })
					.from(movements)
					.where(and(eq(movements.categoryId, id), isIncomeOrOutcome))
			).map((r) => r.type);
			if (!types.every((t) => kindFits(data.kind, t))) return 'kind-locked' as const;
		}
		return tx
			.update(categories)
			.set(data)
			.where(and(eq(categories.id, id), canAccessOwn(userId, categories)))
			.returning({ id: categories.id });
	});
}

export function deleteCategory(userId: string, id: string) {
	return db
		.delete(categories)
		.where(and(eq(categories.id, id), canAccessOwn(userId, categories)))
		.returning({ id: categories.id });
}

export function setCategoryArchived(userId: string, id: string, at: Date | null) {
	return db
		.update(categories)
		.set({ archivedAt: at })
		.where(and(eq(categories.id, id), canAccessOwn(userId, categories)))
		.returning({ id: categories.id });
}
