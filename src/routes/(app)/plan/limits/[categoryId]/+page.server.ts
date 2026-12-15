import { redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { deleteLimit } from '#lib/server/plan/queries.ts';
import { saveLimit } from '#lib/server/plan/limit-form.ts';
import { limitView } from '#lib/server/plan/month-plan.ts';
import { limitGuards, requireLimit, requirePlan } from '#lib/server/plan/guard.ts';
import { requireUser } from '#lib/server/guards.ts';
import { str } from '#lib/server/forms.ts';

export const load: PageServerLoad = async ({ locals, params }) =>
	limitView(requireUser(locals).id, params.categoryId);

export const actions: Actions = {
	/** Saves the limit form's amount (its category and currency stay). */
	update: async ({ locals, request, params }) => {
		const userId = requireUser(locals).id;
		const plan = await requirePlan(userId);
		const limit = await requireLimit(userId, plan.id, params.categoryId);
		const amount = str(await request.formData(), 'amount');

		const saved = await saveLimit(
			userId,
			plan.id,
			{ categoryId: params.categoryId, amount, currency: limit.currency },
			{ values: { amount }, rejectedOn: 'amount' }
		);
		if (saved.failure) return saved.failure;
		redirect(303, '/plan');
	},
	delete: async ({ locals, params }) => {
		const userId = requireUser(locals).id;
		const plan = await requirePlan(userId);
		limitGuards.requireId(params.categoryId);
		const rows = await deleteLimit(userId, plan.id, params.categoryId);
		if (rows.length === 0) limitGuards.notFound();
		redirect(303, '/plan');
	}
};
