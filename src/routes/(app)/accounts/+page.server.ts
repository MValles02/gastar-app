import type { PageServerLoad } from './$types';
import { accountsWithBalances, hasAnyAccount } from '#lib/server/accounts/queries.ts';
import { accountList } from '#lib/server/accounts/view.ts';
import { ACCOUNT_SEARCH_MAX_LENGTH } from '#lib/server/constants.ts';
import { requireUser } from '#lib/server/guards.ts';
import { parseListFilter } from '#lib/list-filter.ts';

export const load: PageServerLoad = async ({ locals, url }) => {
	const userId = requireUser(locals).id;
	const filters = parseListFilter(url.searchParams, {
		qMax: ACCOUNT_SEARCH_MAX_LENGTH,
		currencyDefault: ''
	});
	const { q, archived, currency } = filters;

	const [anyAccount, all] = await Promise.all([
		hasAnyAccount(userId),
		accountsWithBalances(userId, { archived: true })
	]);
	const { facets, groups } = accountList(all, filters);

	return {
		filters: { q, archived, currency },
		facets,
		hasAnyAccount: anyAccount,
		groups
	};
};
