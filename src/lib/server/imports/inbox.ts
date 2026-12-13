import { localDay } from '#lib/dates.ts';
import { es } from '#lib/copy/es.ts';
import type { Currency } from '#lib/money.ts';
import { dayHeading } from '../month';
import { counterAccountsOf, type suggestionContext } from './approve';
import { importPrefill, importTitle, installmentAmounts } from './rules';
import { importSource } from './sources';
import type { listPendingImports } from './store';

// The inbox (/imports) as the page shows it.

/** "Recién", "Hace 5 min", "Hace 2 h", "Hace 3 d". */
export function agoLabel(at: Date, now: Date): string {
	const min = Math.max(0, Math.floor((now.getTime() - at.getTime()) / 60_000));
	if (min < 1) return es.imports.inbox.ago.now;
	if (min < 60) return es.imports.inbox.ago.min(min);
	if (min < 24 * 60) return es.imports.inbox.ago.hour(Math.floor(min / 60));
	return es.imports.inbox.ago.day(Math.floor(min / (24 * 60)));
}

/** The pending items grouped by day with each one's suggestion, and how many have one. */
export function inboxGroups(
	items: Awaited<ReturnType<typeof listPendingImports>>,
	ctx: Awaited<ReturnType<typeof suggestionContext>>,
	today: string
) {
	// The source only disambiguates when the pending items come from more than one.
	const mixed = new Set(items.map((i) => i.source)).size > 1;
	let suggested = 0;
	const groups: {
		day: string;
		heading: string;
		items: {
			id: string;
			title: string;
			amount: number;
			currency: Currency;
			isCredit: boolean;
			suggestion: string | null;
			/** The suggestion's category look, a transfer, or null when there is none. */
			look: { category: { icon: string | null; color: string | null } } | { transfer: true } | null;
			source: string | null;
			/** Cuotas of an installment purchase and the fixed payment amount of each; null otherwise. */
			cuotas: { n: number; amount: number } | null;
		}[];
	}[] = [];
	for (const i of items) {
		const day = localDay(i.occurredAt);
		let group = groups.at(-1);
		if (group?.day !== day) {
			group = { day, heading: dayHeading(day, today), items: [] };
			groups.push(group);
		}
		const prefill = importPrefill(
			i,
			ctx.rules,
			ctx.categories,
			counterAccountsOf(ctx.accounts, i),
			ctx.fixed
		);
		const suggestion = prefill.suggestion;
		if (suggestion !== null) suggested++;
		const category = ctx.categories.find((c) => c.id === prefill.categoryId);
		const look = category
			? { category: { icon: category.icon, color: category.color } }
			: suggestion !== null && prefill.type === 'transfer'
				? { transfer: true as const }
				: null;
		group.items.push({
			id: i.id,
			// A suggested row reads as what it will be booked as (the rule's description).
			title: suggestion !== null ? prefill.description : importTitle(i),
			amount: i.amount,
			currency: i.currency,
			isCredit: i.isCredit,
			suggestion,
			look,
			source: mixed ? importSource(i.source).label : null,
			cuotas:
				i.installments && i.installmentTotal
					? {
							n: i.installments,
							amount: installmentAmounts(i.installmentTotal, i.installments, i.currency).rule
						}
					: null
		});
	}

	return { groups, suggested };
}
