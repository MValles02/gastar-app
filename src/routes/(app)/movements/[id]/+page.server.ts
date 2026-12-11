import { redirect } from '@sveltejs/kit';
import { es } from '#lib/copy/es.ts';
import { formFail } from '#lib/form.ts';
import type { Actions, PageServerLoad } from './$types';
import { parseMovementForm } from '#lib/server/movements/form.ts';
import { str } from '#lib/server/forms.ts';
import { isUuid } from '#lib/server/db/util.ts';
import { deleteMovement, setMovementRule, updateMovement } from '#lib/server/movements/queries.ts';
import { requireUser } from '#lib/server/guards.ts';
import {
	detailOf,
	failIfUnavailable,
	findMovement,
	keptRefs,
	notFound,
	requireId
} from '#lib/server/movements/detail.ts';
import { resolvePostedMovement } from '#lib/server/movements/pickers.ts';

export const load: PageServerLoad = ({ locals, params }) =>
	detailOf(requireUser(locals).id, params.id);

export const actions: Actions = {
	/**
	 * Saves the movement form with the create form's validation (its own archived refs stay allowed),
	 * then its fixed-payment link when the form sent one.
	 */
	update: async ({ request, locals, params }) => {
		const userId = requireUser(locals).id;
		const m = await findMovement(userId, params.id);
		const fd = await request.formData();
		const parsed = parseMovementForm(fd);
		const { values } = parsed;
		if (!parsed.ok) return formFail(400, { values, errors: parsed.errors });

		const { resolved } = await resolvePostedMovement(userId, parsed.data, keptRefs(m));
		if (!resolved.ok) return formFail(400, { values, errors: resolved.errors });

		const recurringId = fd.has('recurringId') ? str(fd, 'recurringId') : null;
		if (recurringId && !isUuid(recurringId))
			return formFail(400, {
				values,
				errors: { recurringId: es.movements.errors.recurringInvalid }
			});

		let rows;
		try {
			rows = await updateMovement(userId, params.id, resolved.row);
		} catch (e) {
			return failIfUnavailable(e, values);
		}
		if (rows.length === 0) notFound();
		if (recurringId !== null && recurringId !== (m.recurringId ?? '')) {
			const linked = await setMovementRule(userId, params.id, recurringId || null);
			if (linked === 'taken')
				return formFail(400, {
					values,
					errors: { recurringId: es.movements.errors.recurringTaken }
				});
		}
		redirect(303, `/movements/${params.id}`);
	},
	delete: async ({ locals, params }) => {
		const userId = requireUser(locals).id;
		requireId(params.id);
		if ((await deleteMovement(userId, params.id)).length === 0) notFound();
		redirect(303, '/movements');
	}
};
