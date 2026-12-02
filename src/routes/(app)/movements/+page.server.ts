import type { PageServerLoad } from './$types';
import { listAccounts } from '#lib/server/accounts/queries.ts';
import { listCategories } from '#lib/server/categories/queries.ts';
import { movementPage } from '#lib/server/movements/recent.ts';
import { localDay } from '#lib/server/month.ts';
import {
	countMovements,
	filterCurrency,
	movementQueryFromUrl
} from '#lib/server/movements/filters.ts';
import { dayNet, listMovements } from '#lib/server/movements/queries.ts';
import { CURRENCIES } from '#lib/money.ts';
import { es } from '#lib/copy/es.ts';
import { accountItem, categoryItem } from '#lib/server/movements/pickers.ts';
import { requireUser } from '#lib/server/guards.ts';

export const load: PageServerLoad = async ({ locals, url }) => {
	const userId = requireUser(locals).id;
	const today = localDay(new Date());
	const { query, filters, allDates, page, activeCount } = movementQueryFromUrl(url, today);
	const { account: accountIds, category: categoryIds } = query;

	const [rows, accountRows, categoryRows, count] = await Promise.all([
		listMovements(userId, query, page),
		listAccounts(userId, { archived: true }),
		listCategories(userId, { archived: true }),
		activeCount > 0 ? countMovements(userId, query) : null
	]);

	// Filter/search active: total matches.
	const summary = count !== null ? { count } : null;

	const { months, hasNext } = movementPage(rows, today, filterCurrency(query, accountRows));

	// Rows are newest first: the page spans the last day to the first. Totals cover every page.
	const days = months.flatMap((mo) => mo.days);
	if (days.length) {
		const net = await dayNet(userId, query, days.at(-1)!.day, days[0].day);
		for (const g of days) {
			g.net = CURRENCIES.flatMap((currency) => {
				const cents = net
					.filter((n) => n.day === g.day && n.currency === currency)
					.reduce((a, n) => a + n.income - n.outcome, 0);
				return cents ? [{ cents, currency }] : [];
			});
			// A day with no net (transfers only) shows one neutral 0 in its first row's currency.
			if (!g.net.length) g.net = [{ cents: 0, currency: g.items[0].currency }];
		}
	}

	return {
		filters,
		allDates,
		accountIds,
		categoryIds,
		months,
		summary,
		accounts: [
			{ id: '', name: es.movements.all, icon: 'accounts' as const, color: null },
			...accountRows.map(accountItem)
		],
		categories: [
			{ id: '', name: es.movements.all, icon: 'categories' as const, color: null },
			...categoryRows.map(categoryItem)
		],
		page,
		hasNext,
		activeCount
	};
};
