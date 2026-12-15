import { localDay } from '#lib/dates.ts';
import { formFail } from '#lib/form.ts';
import { redirect } from '@sveltejs/kit';
import { es } from '#lib/copy/es.ts';
import { postedItemId, undoApprovalAction } from '#lib/server/imports/actions.ts';
import {
	approveAllSuggested,
	approveSuggestion,
	suggestionContext
} from '#lib/server/imports/approve.ts';
import { sourceStatus, syncNow } from '#lib/server/imports/automatic.ts';
import { linkedSources } from '#lib/server/imports/connections.ts';
import { getGaliciaConnection } from '#lib/server/imports/galicia/connection.ts';
import {
	discardUnmatched,
	keepUnmatched,
	listUnmatchedAlerts
} from '#lib/server/imports/galicia/unmatched.ts';
import { listUnknownCards } from '#lib/server/imports/cards.ts';
import { importTitle } from '#lib/server/imports/rules.ts';
import { agoLabel, inboxGroups } from '#lib/server/imports/inbox.ts';
import { getImport, listAutoApproved, listPendingImports } from '#lib/server/imports/store.ts';
import { pgErrorCode } from '#lib/server/db/errors.ts';
import { shortDay } from '#lib/locale.ts';
import { requireUser } from '#lib/server/guards.ts';
import type { Actions, PageServerLoad } from './$types';
import { importBulkHref, readImportFlags } from '#lib/toast-flags.ts';

export const load: PageServerLoad = async ({ locals, url }) => {
	const userId = requireUser(locals).id;
	const [{ mp, gmail }, galicia, items, ctx, autoRows, unmatched] = await Promise.all([
		sourceStatus(userId),
		getGaliciaConnection(userId),
		listPendingImports(userId),
		suggestionContext(userId),
		listAutoApproved(userId),
		listUnmatchedAlerts(userId)
	]);
	const linked = linkedSources({ mp, gmail }, galicia);
	// Nothing to review and no source linked: send the user to the connections.
	if (
		!linked.mp &&
		!linked.galicia &&
		!linked.gmail &&
		items.length === 0 &&
		autoRows.length === 0
	) {
		redirect(303, '/profile/vinculaciones');
	}
	// Each automatic source's status, only while it is linked.
	const sync = linked.mp ? mp : null;
	const gmailState = linked.gmail ? gmail : null;
	const unknownCards = linked.gmail ? await listUnknownCards(userId) : [];

	const now = new Date();
	const today = localDay(now);
	const { groups, suggested } = inboxGroups(items, ctx, today);

	const { bulk, upload } = readImportFlags(url.searchParams);
	return {
		mpLinked: linked.mp,
		gmailLinked: gmail?.state === 'linked',
		// Cards with alerts whose type the user has not said yet.
		unknownCards,
		// Credit-card alerts still without a statement line after two statements.
		unmatched: unmatched.map((i) => ({
			id: i.id,
			title: importTitle(i),
			amount: i.amount,
			currency: i.currency,
			day: localDay(i.occurredAt)
		})),
		// Gmail's failure, labelled (shown next to Mercado Pago's result).
		gmailError: gmailState?.errorLabel ?? null,
		suggested,
		bulk,
		// A statement upload just landed (Banco Galicia): new items and how many were auto-approved.
		upload,
		needsReconnect: mp?.state === 'reconnect',
		running: !!sync?.running,
		// 'payments' or 'report' while running; null when idle.
		phase: sync?.progress.phase ?? null,
		newItems: sync?.progress.newItems ?? null,
		autoApproved: sync?.progress.autoApproved ?? null,
		// Mercado Pago's failure, labelled.
		lastError: sync?.errorLabel ?? null,
		lastRun:
			sync?.lastRunAt || gmailState?.lastRunAt
				? agoLabel((sync?.lastRunAt ?? gmailState?.lastRunAt)!, now)
				: null,
		groups,
		// Approved automatically in the last 30 days, each one undoable, titled by what the movement is called.
		auto: autoRows.map((i) => ({
			id: i.id,
			title: i.description.trim() || importTitle(i),
			amount: i.amount,
			currency: i.currency,
			isCredit: i.isCredit,
			// "Categoría · fecha", the date short enough for a phone: "Hoy", "Ayer" or "25 oct".
			date: shortDay(localDay(i.occurredAt), now, { relative: true }),
			target: i.category ?? i.counterAccount,
			// The movement's category look; null for a transfer (it shows the transfer icon).
			look: i.category ? { icon: i.categoryIcon, color: i.categoryColor } : null
		}))
	};
};

export const actions: Actions = {
	sync: async ({ locals }) => {
		if (!(await syncNow(requireUser(locals).id))) redirect(303, '/profile/vinculaciones');
		redirect(303, '/imports');
	},

	/** Quick "Aprobar" of one suggested row; answers with the id so the page can offer Deshacer. */
	approveOne: async ({ locals, request }) => {
		const userId = requireUser(locals).id;
		const id = await postedItemId(request);
		if (!id) return formFail(400, { errors: { form: es.imports.errors.approveFailed } });
		const item = await getImport(userId, id);
		if (!item || item.status !== 'pending')
			return formFail(409, { errors: { form: es.imports.inbox.alreadyReviewed } });
		const ctx = await suggestionContext(userId);
		try {
			const out = await approveSuggestion(userId, item, ctx);
			if (out === 'none') return formFail(400, { errors: { form: es.imports.errors.review } });
			if (out === 'approved') return { approvedId: id };
			return formFail(409, { errors: { form: es.imports.inbox.alreadyReviewed } });
		} catch (e) {
			console.error('[imports] quick approve failed', pgErrorCode(e) ?? 'unknown');
			return formFail(400, { errors: { form: es.imports.errors.approveFailed } });
		}
	},

	undoApprove: undoApprovalAction,

	/** "Descartar" of an alert that never appeared in a statement: undoes its movement and rejects the item. */
	discardUnmatched: async ({ locals, request }) => {
		const userId = requireUser(locals).id;
		const id = await postedItemId(request);
		if (!id) return formFail(400, { errors: { form: es.imports.inbox.unmatchedFailed.discard } });
		const result = await discardUnmatched(userId, id);
		if (result === 'changed') {
			return formFail(409, { errors: { form: es.imports.errors.discardChanged } });
		}
		if (result === 'stale')
			return formFail(409, { errors: { form: es.imports.inbox.unmatchedFailed.discard } });
		return { discardedId: id };
	},

	/** "Dejar": keeps the alert's movement and drops it from the list. */
	keepUnmatched: async ({ locals, request }) => {
		const id = await postedItemId(request);
		if (!id || !(await keepUnmatched(requireUser(locals).id, id))) {
			return formFail(409, { errors: { form: es.imports.inbox.unmatchedFailed.keep } });
		}
		return { keptId: id };
	},

	approveSuggested: async ({ locals }) => {
		const userId = requireUser(locals).id;
		const { approved, skipped } = await approveAllSuggested(userId, false);
		redirect(303, importBulkHref(approved, skipped));
	}
};
