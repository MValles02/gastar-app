import { localDay, monthDays, monthRange } from '#lib/dates.ts';
import { formFail } from '#lib/form.ts';
import { redirect } from '@sveltejs/kit';
import { es } from '#lib/copy/es.ts';
import type { Actions, PageServerLoad } from './$types';
import { parseCategoryForm, toFormValues } from '#lib/server/categories/form.ts';
import {
	categoryMonthNet,
	deleteCategory,
	getCategory,
	isCategoryReferenced,
	kindLock,
	setCategoryArchived,
	updateCategoryChecked,
	writeIfNameFree
} from '#lib/server/categories/queries.ts';
import { toCurrencyNets } from '#lib/server/categories/view.ts';
import { archiveActions, deleteUnlessReferenced, lifecycleState } from '#lib/server/lifecycle.ts';
import { monthNav, monthParam } from '#lib/server/month.ts';
import { notFoundHelpers, requireUser } from '#lib/server/guards.ts';
import { CATEGORY_KINDS } from '#lib/movement.ts';

const guards = notFoundHelpers(es.categories.errors.notFound);
const { notFound, find } = guards;

/** The category as the drawer shows it. */
async function categoryOf(userId: string, id: string) {
	const category = await find(id, async () => (await getCategory(userId, id))[0]);
	const fits = await kindLock(userId, id);
	// A kind is allowed only when every movement fits it; the saved kind stays selectable, every other blocked kind is disabled.
	const disabledKinds = CATEGORY_KINDS.filter((k) => k !== category.kind && !fits(k));
	const { archivedAt, ...rest } = category;
	return { category: { ...rest, archived: archivedAt !== null }, disabledKinds };
}

export const load: PageServerLoad = async ({ locals, params, url }) => {
	const userId = requireUser(locals).id;
	const detail = await categoryOf(userId, params.id);

	const now = new Date();
	const month = monthParam(url, { clamp: false }, now);
	const [rows, referenced] = await Promise.all([
		categoryMonthNet(userId, params.id, monthRange(month)),
		isCategoryReferenced(userId, params.id)
	]);

	return {
		...detail,
		values: toFormValues(detail.category),
		nav: monthNav(month, now),
		// Opened for a month (from Reportes, or with the arrows): its Movimientos link lists that month.
		movementsRange: url.searchParams.has('month') ? monthDays(month, localDay(now)) : null,
		nets: toCurrencyNets(rows),
		actions: lifecycleState({ referenced, archived: detail.category.archived })
	};
};

export const actions: Actions = {
	/** Saves the category form, with the create form's validation. */
	update: async ({ locals, params, request }) => {
		const userId = requireUser(locals).id;
		const { category: current } = await categoryOf(userId, params.id);
		const parsed = parseCategoryForm(await request.formData());
		if (!parsed.ok) return formFail(400, { values: parsed.values, errors: parsed.errors });

		// Only a kind change is checked: a legacy category can still be renamed or recoloured.
		const rows = await writeIfNameFree(() =>
			updateCategoryChecked(userId, params.id, parsed.data, parsed.data.kind !== current.kind)
		);
		if (!rows)
			return formFail(400, {
				values: parsed.values,
				errors: { name: es.categories.errors.duplicateName }
			});
		if (rows === 'kind-locked')
			return formFail(400, {
				values: parsed.values,
				errors: { kind: es.categories.errors.kindLocked }
			});
		if (rows.length === 0) notFound();
		redirect(303, `/categories/${params.id}`);
	},
	...archiveActions(setCategoryArchived, guards),
	delete: deleteUnlessReferenced(
		{
			remove: deleteCategory,
			message: es.categories.errors.deleteReferenced,
			redirectTo: '/categories'
		},
		guards
	)
};
