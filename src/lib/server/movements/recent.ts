import { categoryLook } from '#lib/appearance.ts';
import type { Currency } from '#lib/money.ts';
import { signOf, type MovementType } from '#lib/movement.ts';
import { dayHeading, localDay, monthHeading } from '../month';
import { MOVEMENTS_PAGE_SIZE } from '#lib/server/constants.ts';

export type RecentRow = {
	id: string;
	type: MovementType;
	description: string;
	occurredAt: Date;
	amount: number;
	destinationAmount: number | null;
	accountName: string;
	accountCurrency: Currency;
	destinationAccountName: string | null;
	destinationCurrency: Currency | null;
	categoryName: string | null;
	categoryIcon: string | null;
	categoryColor: string | null;
};

export function toRecentItem(row: RecentRow, currency: Currency) {
	const raw =
		row.type === 'transfer' && row.accountCurrency !== currency
			? (row.destinationAmount ?? row.amount)
			: row.amount;
	const sign = signOf(row.type);
	const look = categoryLook({ icon: row.categoryIcon, color: row.categoryColor }, null);
	return {
		id: row.id,
		type: row.type,
		description: row.description,
		accountName: row.accountName,
		categoryName: row.categoryName,
		categoryIcon: look.icon,
		categoryColor: look.color,
		destinationAccountName: row.destinationAccountName,
		occurredAt: row.occurredAt,
		currency,
		amount: sign === 'negative' ? -raw : raw,
		sign
	};
}

type Item = ReturnType<typeof toRecentItem> & {
	currency: Currency;
	secondary: { cents: number; currency: Currency } | null;
};

export function groupByMonthDay(
	rows: RecentRow[],
	today: string,
	filterCurrency: Currency | undefined
) {
	const months: {
		ym: string;
		label: string;
		days: {
			day: string;
			heading: string;
			net: { cents: number; currency: Currency }[];
			items: Item[];
		}[];
	}[] = [];
	for (const r of rows) {
		const day = localDay(r.occurredAt);
		const ym = day.slice(0, 7);
		// A cross-currency transfer with no currency filter leads with its destination side.
		const crossCurrency =
			r.type === 'transfer' &&
			r.destinationCurrency !== null &&
			r.destinationCurrency !== r.accountCurrency &&
			r.destinationAmount !== null;
		const currency = filterCurrency ?? (crossCurrency ? r.destinationCurrency! : r.accountCurrency);
		let month = months.at(-1);
		if (month?.ym !== ym) {
			month = { ym, label: monthHeading(ym), days: [] };
			months.push(month);
		}
		let group = month.days.at(-1);
		if (group?.day !== day) {
			// The current month's days use the short heading; any other month the long one.
			const heading = dayHeading(day, today, ym === today.slice(0, 7));
			group = { day, heading, net: [], items: [] };
			month.days.push(group);
		}
		// Cross-currency transfer: the other side's amount goes underneath.
		const secondary = !crossCurrency
			? null
			: currency === r.accountCurrency
				? { cents: r.destinationAmount!, currency: r.destinationCurrency! }
				: !filterCurrency
					? { cents: r.amount, currency: r.accountCurrency }
					: null;
		group.items.push({ ...toRecentItem(r, currency), currency, secondary });
	}
	return months;
}

/** One page of rows (fetched with a lookahead row) grouped by month and day, and whether another page follows. */
export function movementPage(rows: RecentRow[], today: string, currency: Currency | undefined) {
	const hasNext = rows.length > MOVEMENTS_PAGE_SIZE;
	return { months: groupByMonthDay(rows.slice(0, MOVEMENTS_PAGE_SIZE), today, currency), hasNext };
}
