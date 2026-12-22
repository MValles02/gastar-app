import { es } from '#lib/copy/es.ts';
import { and, desc, eq, inArray, isNotNull, isNull, lte, or, sql, type SQL } from 'drizzle-orm';
import { db } from '../db';
import {
	categories,
	financialAccounts,
	movements,
	planCategoryLimits,
	recurringMovements,
	spendingPlans
} from '../db/schema';
import { inRange, localDate, total, type Range } from '../db/sql';
import { canAccessOwn, ownedMovements, userOwned } from '../access';
import { ownedCategoryOf } from '../categories/queries';
import type { Currency } from '#lib/money.ts';
import { PLAN_CURRENCY, type PlanSavings } from '#lib/plan.ts';

/** The plan is the user's `PLAN_CURRENCY` row; legacy USD rows are never read. */
const ownPlan = (userId: string) =>
	and(canAccessOwn(userId, spendingPlans), eq(spendingPlans.currency, PLAN_CURRENCY));

const ownPlanById = (userId: string, planId: string) =>
	and(eq(spendingPlans.id, planId), canAccessOwn(userId, spendingPlans));

export function getPlan(userId: string) {
	return db
		.select({
			id: spendingPlans.id,
			currency: spendingPlans.currency,
			savings: spendingPlans.savings,
			savingsPercent: spendingPlans.savingsPercent,
			month: spendingPlans.month
		})
		.from(spendingPlans)
		.where(ownPlan(userId))
		.limit(1);
}

export function currentPlanLimits(userId: string) {
	return limitRows(userId, eq(spendingPlans.currency, PLAN_CURRENCY));
}

export async function latestTransferRate(userId: string) {
	const [row] = await ownedMovements(userId, {
		rate: movements.exchangeRate,
		occurredAt: movements.occurredAt
	})
		.where(
			and(
				eq(movements.type, 'transfer'),
				isNotNull(movements.exchangeRate),
				lte(movements.occurredAt, sql`now()`)
			)
		)
		.orderBy(desc(movements.occurredAt), desc(movements.createdAt))
		.limit(1);
	return row ? { rate: row.rate!, occurredAt: row.occurredAt } : null;
}

export function planLimits(userId: string, planId: string) {
	return limitRows(userId, eq(planCategoryLimits.planId, planId));
}

function limitRows(userId: string, where: SQL | undefined) {
	return db
		.select({
			categoryId: planCategoryLimits.categoryId,
			name: categories.name,
			color: categories.color,
			icon: categories.icon,
			amount: planCategoryLimits.amount,
			currency: planCategoryLimits.currency
		})
		.from(planCategoryLimits)
		.innerJoin(
			spendingPlans,
			and(eq(planCategoryLimits.planId, spendingPlans.id), canAccessOwn(userId, spendingPlans))
		)
		.innerJoin(
			categories,
			and(eq(planCategoryLimits.categoryId, categories.id), canAccessOwn(userId, categories))
		)
		.where(where)
		.orderBy(desc(planCategoryLimits.amount), categories.name);
}

const outcomesIn = (range: Range) => and(eq(movements.type, 'outcome'), inRange(range));

const reimbursementsIn = (range: Range) =>
	and(eq(movements.type, 'income'), isNull(movements.recurringId), inRange(range));

/**
 * Outcomes (never transfers) in the range, archived accounts included, summed per account currency,
 * category and linked rule; `planSpent` decides which count.
 */
export function monthOutcomes(userId: string, range: Range) {
	return ownedMovements(userId, {
		currency: financialAccounts.currency,
		categoryId: movements.categoryId,
		recurringId: movements.recurringId,
		amount: total(movements.amount)
	})
		.where(outcomesIn(range))
		.groupBy(financialAccounts.currency, movements.categoryId, movements.recurringId);
}

/** `monthOutcomes` split by local day (YYYY-MM-DD), for the month's spending curve. */
export function monthOutcomesByDay(userId: string, range: Range) {
	return ownedMovements(userId, {
		currency: financialAccounts.currency,
		categoryId: movements.categoryId,
		recurringId: movements.recurringId,
		day: localDate,
		amount: total(movements.amount)
	})
		.where(outcomesIn(range))
		.groupBy(financialAccounts.currency, movements.categoryId, movements.recurringId, localDate);
}

/**
 * Money that came in as income in the range, per account currency and category: incomes linked to an
 * income rule (archived or not), under the rule's category whatever the movement's own, and any other
 * income in a category of kind income. The rest are reimbursements (`monthReimbursements`).
 */
export function monthIncomes(userId: string, range: Range) {
	const categoryId = sql<string>`coalesce(${recurringMovements.categoryId}, ${movements.categoryId})`;
	return ownedMovements(userId, {
		currency: financialAccounts.currency,
		categoryId,
		amount: total(movements.amount)
	})
		.innerJoin(categories, ownedCategoryOf(userId))
		.leftJoin(
			recurringMovements,
			and(
				eq(movements.recurringId, recurringMovements.id),
				eq(recurringMovements.type, 'income'),
				canAccessOwn(userId, recurringMovements)
			)
		)
		.where(
			and(
				eq(movements.type, 'income'),
				inRange(range),
				or(isNotNull(recurringMovements.id), eq(categories.kind, 'income'))
			)
		)
		.groupBy(financialAccounts.currency, categoryId);
}

/**
 * Reimbursements: incomes in the range not linked to a recurring rule (those are income), per
 * account currency and category. They offset spending in the same category (`planSpent`).
 */
export function monthReimbursements(userId: string, range: Range) {
	return ownedMovements(userId, {
		currency: financialAccounts.currency,
		categoryId: movements.categoryId,
		amount: total(movements.amount)
	})
		.where(reimbursementsIn(range))
		.groupBy(financialAccounts.currency, movements.categoryId);
}

/** `monthReimbursements` split by local day (YYYY-MM-DD). */
export function monthReimbursementsByDay(userId: string, range: Range) {
	return ownedMovements(userId, {
		currency: financialAccounts.currency,
		categoryId: movements.categoryId,
		day: localDate,
		amount: total(movements.amount)
	})
		.where(reimbursementsIn(range))
		.groupBy(financialAccounts.currency, movements.categoryId, localDate);
}

export class PlanRejected extends Error {}

export function deletePlan(userId: string) {
	return db.delete(spendingPlans).where(ownPlan(userId)).returning({ id: spendingPlans.id });
}

type PlanMonth = { month: string | null };

export function upsertPlan(userId: string, v: PlanSavings & PlanMonth) {
	return db
		.insert(spendingPlans)
		.values({ ...v, currency: PLAN_CURRENCY, ...userOwned(userId) })
		.onConflictDoUpdate({
			target: [spendingPlans.userId, spendingPlans.currency],
			set: { ...v, updatedAt: new Date() }
		})
		.returning({ id: spendingPlans.id });
}

export function updatePlan(userId: string, patch: Partial<PlanSavings & PlanMonth>) {
	return db
		.update(spendingPlans)
		.set({ ...patch, updatedAt: new Date() })
		.where(ownPlan(userId))
		.returning({ id: spendingPlans.id });
}

export function upsertLimits(
	userId: string,
	planId: string,
	limits: { categoryId: string; amount: number; currency: Currency }[]
) {
	return db.transaction(async (tx) => {
		const [plan] = await tx
			.select({ id: spendingPlans.id })
			.from(spendingPlans)
			.where(ownPlanById(userId, planId));
		if (!plan) throw new PlanRejected(es.plan.errors.notFound);
		const ids = limits.map((l) => l.categoryId);
		const owned = await tx
			.select({ id: categories.id })
			.from(categories)
			.where(and(inArray(categories.id, ids), canAccessOwn(userId, categories)));
		if (owned.length !== new Set(ids).size)
			throw new PlanRejected(es.common.fields.pickValidCategory);
		for (const l of limits)
			await tx
				.insert(planCategoryLimits)
				.values({ ...l, planId })
				.onConflictDoUpdate({
					target: [planCategoryLimits.planId, planCategoryLimits.categoryId],
					set: { amount: l.amount, currency: l.currency }
				});
	});
}

export function deleteLimit(userId: string, planId: string, categoryId: string) {
	const plans = db
		.select({ id: spendingPlans.id })
		.from(spendingPlans)
		.where(ownPlanById(userId, planId));
	return db
		.delete(planCategoryLimits)
		.where(
			and(eq(planCategoryLimits.categoryId, categoryId), inArray(planCategoryLimits.planId, plans))
		)
		.returning({ categoryId: planCategoryLimits.categoryId });
}
