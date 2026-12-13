import { localDay } from '#lib/dates.ts';
import { CURRENCIES } from '#lib/money.ts';
import { categoryLook } from '#lib/appearance.ts';
import type { Currency } from '#lib/money.ts';
import type { dayNet } from './queries';
import { signOf, type MovementType } from '#lib/movement.ts';
import { dayHeading, monthHeading } from '../month';
import { MOVEMENTS_PAGE_SIZE } from '#lib/server/constants.ts';

type RecentRow = {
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
	// Only a currency filter for the destination's currency shows the destination side.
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
};

function groupByMonthDay(rows: RecentRow[], today: string, filterCurrency: Currency | undefined) {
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
		// With no currency filter a row leads with its own account's side (a transfer: the origin).
		const currency = filterCurrency ?? r.accountCurrency;
		let month = months.at(-1);
		if (month?.ym !== ym) {
			month = { ym, label: monthHeading(ym), days: [] };
			months.push(month);
		}
		let group = month.days.at(-1);
		if (group?.day !== day) {
			// One heading format for every day.
			const heading = dayHeading(day, today);
			group = { day, heading, net: [], items: [] };
			month.days.push(group);
		}
		group.items.push({ ...toRecentItem(r, currency), currency });
	}
	return months;
}

/** One page of rows (fetched with a lookahead row) grouped by month and day, and whether another page follows. */
export function movementPage(rows: RecentRow[], today: string, currency: Currency | undefined) {
	const hasNext = rows.length > MOVEMENTS_PAGE_SIZE;
	return { months: groupByMonthDay(rows.slice(0, MOVEMENTS_PAGE_SIZE), today, currency), hasNext };
}

type Day = ReturnType<typeof groupByMonthDay>[number]['days'][number];

/**
 * Sets each day's net per currency from `dayNet` rows. A day with no net (transfers only) shows one
 * neutral 0 in its first row's currency.
 */
export function setDayNets(days: Day[], net: Awaited<ReturnType<typeof dayNet>>) {
	for (const g of days) {
		g.net = CURRENCIES.flatMap((currency) => {
			const cents = net
				.filter((n) => n.day === g.day && n.currency === currency)
				.reduce((a, n) => a + n.income - n.outcome, 0);
			return cents ? [{ cents, currency }] : [];
		});
		if (!g.net.length) g.net = [{ cents: 0, currency: g.items[0].currency }];
	}
}
