import { and, asc, eq, gte, inArray, ne, or, sql } from 'drizzle-orm';
import { addDays, dayStart, localDay } from '#lib/dates.ts';
import { CARD_NETWORK, CARD_NETWORKS, GALICIA_SOURCE } from '#lib/imports.ts';
import { canAccessOwn, ownedMovements } from '../access';
import { CARD_PENDING_DAYS, STATEMENT_STALE_DAYS } from '../constants';
import { db } from '../db';
import { cardStatements, importItems, movements } from '../db/schema';
import { localDate, total } from '../db/sql';

/** What the account's card purchases took from the balance on one day, per source: purchases minus credits. */
type CardDay = { source: string; day: string; amount: number };
type CardStatement = {
	id: string;
	source: string;
	closing: string;
	dueDate: string | null;
	paidOn: string | null;
};

type CardPending = {
	/** Networks with purchases and no recent statement: what is pending is unknown, so nothing else is told. */
	missing: string[];
	/** Taken from the balance and not debited by the bank yet, in cents (negative: credits). */
	amount: number;
	/** Statements not past their due date with purchases of this account, marked as paid or not. */
	statements: { id: string; network: string; dueDate: string; paid: boolean }[];
};

/**
 * Which purchases the bank has not debited on `today`. A purchase belongs to the first statement of its
 * network that closes on or after its day. It is pending while that statement is not uploaded, or is neither
 * marked as paid nor past its due date (one without a due date counts as debited). Null when there is
 * nothing to tell, such as no statement ever uploaded. `statements` come oldest closing first.
 */
function cardPendingOf(
	days: CardDay[],
	statements: CardStatement[],
	today: string
): CardPending | null {
	const result: CardPending = { missing: [], amount: 0, statements: [] };
	let known = false;
	for (const network of CARD_NETWORKS) {
		const source = GALICIA_SOURCE[network];
		const name = CARD_NETWORK[network].name;
		const purchases = days.filter((d) => d.source === source);
		if (purchases.length === 0) continue;
		const uploaded = statements.filter((s) => s.source === source);
		const last = uploaded.at(-1);
		if (last) known = true;
		if (!last || last.closing < addDays(today, -STATEMENT_STALE_DAYS)) {
			result.missing.push(name);
			continue;
		}
		for (const p of purchases) {
			const s = uploaded.find((u) => u.closing >= p.day);
			if (!s) {
				result.amount += p.amount;
				continue;
			}
			if (!s.dueDate || s.dueDate < today) continue;
			if (!s.paidOn) result.amount += p.amount;
			if (!result.statements.some((r) => r.id === s.id))
				result.statements.push({
					id: s.id,
					network: name,
					dueDate: s.dueDate,
					paid: s.paidOn !== null
				});
		}
	}
	if (!known) return null;
	if (result.missing.length > 0) return { ...result, amount: 0, statements: [] };
	return result.amount !== 0 || result.statements.length > 0 ? result : null;
}

/** The account's card purchases the bank has not debited yet (see `cardPendingOf`), worked out on each read. */
export async function cardPending(userId: string, accountId: string) {
	const today = localDay(new Date());
	const [days, statements] = await Promise.all([
		ownedMovements(userId, {
			source: importItems.source,
			day: localDate,
			// A purchase approved as a transfer (a card top-up) leaves the account too.
			amount: total(
				sql`case when ${movements.type} = 'income' then -${movements.amount} else ${movements.amount} end`
			)
		})
			.innerJoin(
				importItems,
				and(eq(importItems.movementId, movements.id), canAccessOwn(userId, importItems))
			)
			.where(
				and(
					eq(movements.accountId, accountId),
					inArray(importItems.source, Object.values(GALICIA_SOURCE)),
					// A credit approved as a transfer left from this account for the one the card is on.
					or(ne(movements.type, 'transfer'), eq(importItems.isCredit, false)),
					gte(movements.occurredAt, dayStart(addDays(today, -CARD_PENDING_DAYS))!)
				)
			)
			.groupBy(importItems.source, localDate),
		db
			.select({
				id: cardStatements.id,
				source: cardStatements.source,
				closing: cardStatements.closing,
				dueDate: cardStatements.dueDate,
				paidOn: cardStatements.paidOn
			})
			.from(cardStatements)
			.where(canAccessOwn(userId, cardStatements))
			.orderBy(asc(cardStatements.closing))
	]);
	return cardPendingOf(days, statements, today);
}

/**
 * Marks a statement as paid today, or takes the mark back. It only changes what counts as debited: no
 * movement, no balance. False when the statement is not the user's.
 */
export async function setStatementPaid(userId: string, id: string, paid: boolean) {
	const rows = await db
		.update(cardStatements)
		.set({ paidOn: paid ? localDay(new Date()) : null })
		.where(and(eq(cardStatements.id, id), canAccessOwn(userId, cardStatements)))
		.returning({ id: cardStatements.id });
	return rows.length > 0;
}
