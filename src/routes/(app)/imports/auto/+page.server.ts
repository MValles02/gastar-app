import { and, eq, inArray } from 'drizzle-orm';
import { db } from '#lib/server/db/index.ts';
import { financialAccounts, importItems, movements } from '#lib/server/db/schema.ts';
import { canAccessMovement, canAccessOwn } from '#lib/server/access.ts';
import { undoApprovalAction } from '#lib/server/imports/actions.ts';
import { importTitle } from '#lib/server/imports/rules.ts';
import { listAutoApproved } from '#lib/server/imports/store.ts';
import { shortDay } from '#lib/locale.ts';
import { localDay } from '#lib/server/month.ts';
import { requireUser } from '#lib/server/guards.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	const userId = requireUser(locals).id;
	const now = new Date();
	const rows = await listAutoApproved(userId);
	// Each row is titled by what the user's movement is called.
	const names = new Map(
		rows.length === 0
			? []
			: (
					await db
						.select({ id: importItems.id, description: movements.description })
						.from(importItems)
						.innerJoin(movements, eq(movements.id, importItems.movementId))
						.innerJoin(financialAccounts, eq(financialAccounts.id, movements.accountId))
						.where(
							and(
								canAccessOwn(userId, importItems),
								canAccessMovement(userId),
								inArray(
									importItems.id,
									rows.map((r) => r.id)
								)
							)
						)
				).map((r) => [r.id, r.description.trim()])
	);
	// Short enough to sit beside the category on a phone: "Hoy", "Ayer" or "25 oct".
	const shortDate = (ymd: string) => shortDay(ymd, now, { relative: true });
	return {
		items: rows.map((i) => ({
			id: i.id,
			title: names.get(i.id) || importTitle(i),
			amount: i.amount,
			currency: i.currency,
			isCredit: i.isCredit,
			date: shortDate(localDay(i.occurredAt)),
			target: i.category ?? i.counterAccount,
			// The movement's category look; null for a transfer (it shows the transfer icon).
			look: i.category ? { icon: i.categoryIcon, color: i.categoryColor } : null
		}))
	};
};

export const actions: Actions = {
	undo: undoApprovalAction
};
