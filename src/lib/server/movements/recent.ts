import { addDays, localDay } from '#lib/dates.ts';
import { CURRENCIES } from '#lib/money.ts';
import { categoryLook } from '#lib/appearance.ts';
import type { Currency } from '#lib/money.ts';
import { es } from '#lib/copy/es.ts';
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
	/** The row's day, only in the upcoming group (elsewhere the heading says it). */
	date?: string;
};

/** Newest first. Rows dated after `today` make one group ("Próximos"), whatever their months. */
function groupByMonthDay(rows: RecentRow[], today: string, filterCurrency: Currency | undefined) {
	const months: {
		ym: string;
		label: string;
		days: {
			/** The upcoming group's is its newest one. */
			day: string;
			upcoming: boolean;
			heading: string;
			net: { cents: number; currency: Currency }[];
			items: Item[];
		}[];
	}[] = [];
	for (const r of rows) {
		const day = localDay(r.occurredAt);
		const ym = day.slice(0, 7);
		const upcoming = day > today;
		// With no currency filter a row leads with its own account's side (a transfer: the origin).
		const currency = filterCurrency ?? r.accountCurrency;
		let month = months.at(-1);
		if (!month || (month.ym !== ym && !upcoming)) {
			month = { ym, label: monthHeading(ym), days: [] };
			months.push(month);
		}
		let group = month.days.at(-1);
		if (!group || (group.day !== day && !upcoming)) {
			const heading = upcoming ? es.movements.upcoming : dayHeading(day, today);
			group = { day, upcoming, heading, net: [], items: [] };
			month.days.push(group);
		}
		group.items.push({
			...toRecentItem(r, currency),
			currency,
			date: upcoming ? dayHeading(day, today) : undefined
		});
	}
	return months;
}

/** One page of rows (fetched with a lookahead row) grouped by month and day, and whether another page follows. */
export function movementPage(rows: RecentRow[], today: string, currency: Currency | undefined) {
	const hasNext = rows.length > MOVEMENTS_PAGE_SIZE;
	return { months: groupByMonthDay(rows.slice(0, MOVEMENTS_PAGE_SIZE), today, currency), hasNext };
}

type Day = ReturnType<typeof groupByMonthDay>[number]['days'][number];

/** The days `setDayNets` needs from `dayNet`: the groups shown, and every upcoming day when that group is one of them. */
export const netRange = (days: Day[], today: string): [from: string, to: string | null] => {
	const last = days.at(-1)!;
	return [last.upcoming ? addDays(today, 1) : last.day, days[0].upcoming ? null : days[0].day];
};

/**
 * Sets each day's net per currency from `dayNet` rows. A day with no net (transfers only) shows one
 * neutral 0 in its first row's currency.
 */
export function setDayNets(days: Day[], net: Awaited<ReturnType<typeof dayNet>>, today: string) {
	for (const g of days) {
		g.net = CURRENCIES.flatMap((currency) => {
			const cents = net
				.filter((n) => (g.upcoming ? n.day > today : n.day === g.day) && n.currency === currency)
				.reduce((a, n) => a + n.income - n.outcome, 0);
			return cents ? [{ cents, currency }] : [];
		});
		if (!g.net.length) g.net = [{ cents: 0, currency: g.items[0].currency }];
	}
}
