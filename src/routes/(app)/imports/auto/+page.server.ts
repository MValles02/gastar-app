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
	// Short enough to sit beside the category on a phone: "Hoy", "Ayer" or "25 oct".
	const shortDate = (ymd: string) => shortDay(ymd, now, { relative: true });
	return {
		items: rows.map((i) => ({
			id: i.id,
			// Each row is titled by what the user's movement is called.
			title: i.description.trim() || importTitle(i),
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
