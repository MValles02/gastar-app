import { redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import {
	deleteRecurring,
	setRecurringArchived,
	updateRecurring
} from '#lib/server/recurring/queries.ts';
import { detailOf, findRule, ruleGuards } from '#lib/server/recurring/detail.ts';
import { archiveActions } from '#lib/server/lifecycle.ts';
import { requireUser } from '#lib/server/guards.ts';
import { editedForm, readRecurringForm } from '#lib/server/recurring/form.ts';

export const load: PageServerLoad = async ({ locals, params }) =>
	detailOf(requireUser(locals).id, params.id);

export const actions: Actions = {
	/** Saves the rule form over the stored rule (its type stays), with the create form's checks. */
	update: async ({ locals, params, request }) => {
		const userId = requireUser(locals).id;
		const rule = await findRule(userId, params.id);
		const r = await readRecurringForm(userId, editedForm(rule, await request.formData()), rule);
		if (r.failure) return r.failure;
		await updateRecurring(userId, params.id, r.data);
		redirect(303, '/plan');
	},
	...archiveActions(setRecurringArchived, ruleGuards),
	delete: async ({ locals, params }) => {
		ruleGuards.requireId(params.id);
		const rows = await deleteRecurring(requireUser(locals).id, params.id);
		if (rows.length === 0) ruleGuards.notFound();
		redirect(303, '/plan');
	}
};
