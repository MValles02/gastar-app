import { formFail } from '#lib/form.ts';
import { redirect } from '@sveltejs/kit';
import { es } from '#lib/copy/es.ts';
import type { Actions, PageServerLoad } from './$types';
import { editedForm, parseAccountForm, toFormValues } from '#lib/server/accounts/form.ts';
import {
	deleteAccount,
	getAccount,
	hasCreditCardImports,
	isAccountReferenced,
	setArchived,
	updateAccount
} from '#lib/server/accounts/queries.ts';
import { adjustBalance } from '#lib/server/accounts/adjust.ts';
import { cardPending, setStatementPaid } from '#lib/server/accounts/card-pending.ts';
import { accountDetail } from '#lib/server/accounts/view.ts';
import { listCategories } from '#lib/server/categories/queries.ts';
import { categoryItem } from '#lib/server/movements/pickers.ts';
import { archiveActions, deleteUnlessReferenced, lifecycleState } from '#lib/server/lifecycle.ts';
import { postedItemId } from '#lib/server/imports/actions.ts';
import { notFoundHelpers, requireUser } from '#lib/server/guards.ts';

const guards = notFoundHelpers(es.accounts.errors.notFound);
const { notFound, find, requireId } = guards;

const statementGuards = notFoundHelpers(es.accounts.card.notFound);

const detailOf = (userId: string, id: string) => find(id, () => accountDetail(userId, id));

export const load: PageServerLoad = async ({ locals, params }) => {
	const userId = requireUser(locals).id;
	const detail = await detailOf(userId, params.id);
	const [referenced, cardImports, pending, categories] = await Promise.all([
		isAccountReferenced(userId, params.id),
		hasCreditCardImports(userId, params.id),
		cardPending(userId, params.id),
		listCategories(userId, { byUsage: true })
	]);
	return {
		...detail,
		values: toFormValues(detail.account),
		cardImports,
		cardPending: pending,
		categories: categories.map(categoryItem),
		actions: lifecycleState({ referenced, archived: detail.account.archived })
	};
};

/** "Ya lo pagué" of the posted card statement, and its undo. */
const markPaid =
	(paid: boolean): Actions[string] =>
	async ({ locals, params, request }) => {
		const userId = requireUser(locals).id;
		await find(params.id!, async () => (await getAccount(userId, params.id!))[0]);
		const id = await postedItemId(request);
		if (!id || !(await setStatementPaid(userId, id, paid))) statementGuards.notFound();
	};

export const actions: Actions = {
	/** Saves the account form over the stored account (its currency stays), with the create form's validation. */
	update: async ({ locals, params, request }) => {
		const userId = requireUser(locals).id;
		const { account } = await detailOf(userId, params.id);
		const parsed = parseAccountForm(editedForm(account, await request.formData()), 'edit');
		if (!parsed.ok) return formFail(400, { values: parsed.values, errors: parsed.errors });
		const rows = await updateAccount(userId, params.id, parsed.data);
		if (rows.length === 0) notFound();
		redirect(303, `/accounts/${params.id}`);
	},
	/** Adds the movement that brings the balance to the typed one (`adjustBalance`). */
	adjust: async ({ locals, params, request }) => {
		const userId = requireUser(locals).id;
		requireId(params.id);
		const result = (await adjustBalance(userId, params.id, await request.formData())) ?? notFound();
		if (!result.ok) return formFail(400, { values: result.values, errors: result.errors });
		redirect(303, `/accounts/${params.id}`);
	},
	payStatement: markPaid(true),
	unpayStatement: markPaid(false),
	...archiveActions(setArchived, guards),
	delete: deleteUnlessReferenced(
		{
			remove: deleteAccount,
			message: es.accounts.errors.deleteReferenced,
			redirectTo: '/accounts'
		},
		guards
	)
};
