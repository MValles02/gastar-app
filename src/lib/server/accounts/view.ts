import { CURRENCY_OPTIONS, type Currency } from '#lib/money.ts';
import { listRowShown, matchesQuery } from '#lib/list-filter.ts';
import { accountsWithBalances } from './queries';

/** The account as the detail shows it, with its balance; null when it is not the user's or does not exist. */
export async function accountDetail(userId: string, id: string) {
	const [account] = await accountsWithBalances(userId, { id });
	if (!account) return null;
	const { archivedAt, balance, ...rest } = account;
	return { account: { ...rest, archived: archivedAt !== null }, balance };
}

/**
 * The list's drawer facets and the per-currency groups of the rows that pass the filters. A group's total
 * is the currency's Saldo total (Inicio): every account in it, archived included, whatever is shown.
 */
export function accountList<
	A extends {
		id: string;
		name: string;
		currency: Currency;
		balance: number;
		archivedAt: Date | null;
	}
>(all: A[], filters: { q: string; archived: boolean; currency: Currency | '' }) {
	// The drawer counts the staged choice client-side from these (every account, archived included).
	const facets = all.map((a) => ({
		currency: a.currency,
		archived: a.archivedAt !== null,
		match: matchesQuery(a.name, filters.q)
	}));
	const shown = all.filter((_, i) => listRowShown(facets[i], filters));
	const groups = CURRENCY_OPTIONS.flatMap(({ value: cur, label }) => {
		const items = shown.filter((a) => a.currency === cur);
		if (items.length === 0) return [];
		const total = all.filter((a) => a.currency === cur).reduce((s, a) => s + a.balance, 0);
		return [{ currency: cur, label, total, accounts: items }];
	});
	return { facets, groups };
}
