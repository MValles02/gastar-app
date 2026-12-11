import { redirect } from '@sveltejs/kit';
import { es } from '#lib/copy/es.ts';
import { formFail } from '#lib/form.ts';
import type { Actions, PageServerLoad } from './$types';
import { editedForm, parseAccountForm, toFormValues } from '#lib/server/accounts/form.ts';
import {
	deleteAccount,
	isAccountReferenced,
	setArchived,
	updateAccount
} from '#lib/server/accounts/queries.ts';
import { accountDetail } from '#lib/server/accounts/view.ts';
import { archiveActions, deleteUnlessReferenced, lifecycleState } from '#lib/server/lifecycle.ts';
import { notFoundHelpers, requireUser } from '#lib/server/guards.ts';

const guards = notFoundHelpers(es.accounts.errors.notFound);
const { notFound, requireId } = guards;

async function detailOf(userId: string, id: string) {
	return (await accountDetail(userId, id)) ?? notFound();
}

export const load: PageServerLoad = async ({ locals, params }) => {
	const userId = requireUser(locals).id;
	requireId(params.id);
	const detail = await detailOf(userId, params.id);
	const referenced = await isAccountReferenced(userId, params.id);
	return {
		...detail,
		values: toFormValues(detail.account),
		actions: lifecycleState({ referenced, archived: detail.account.archived })
	};
};

export const actions: Actions = {
	/** Saves the account form over the stored account (its currency stays), with the create form's validation. */
	update: async ({ locals, params, request }) => {
		const userId = requireUser(locals).id;
		requireId(params.id);
		const { account } = await detailOf(userId, params.id);
		const parsed = parseAccountForm(editedForm(account, await request.formData()), 'edit');
		if (!parsed.ok) return formFail(400, { values: parsed.values, errors: parsed.errors });
		const rows = await updateAccount(userId, params.id, parsed.data);
		if (rows.length === 0) notFound();
		redirect(303, `/accounts/${params.id}`);
	},
	...archiveActions(setArchived, guards),
	delete: deleteUnlessReferenced(
		{
			isReferenced: isAccountReferenced,
			remove: deleteAccount,
			message: es.accounts.errors.deleteReferenced,
			redirectTo: '/accounts'
		},
		guards
	)
};
