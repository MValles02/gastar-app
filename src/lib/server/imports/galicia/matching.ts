import { DAY_MS } from '#lib/shared/runtime.js';
import { and, eq, inArray, isNotNull, isNull, like, gte, lt, or, type SQL } from 'drizzle-orm';
import { addDays, dayStart, localDay } from '#lib/dates.ts';
import type { Currency } from '#lib/money.ts';
import { canAccessAccount, canAccessOwn } from '../../access';
import { db } from '../../db';
import { exists } from '../../db/sql';
import { cardAlerts, financialAccounts, importItems, recurringMovements } from '../../db/schema';
import { batches, type ImportRow } from '../ingest';
import { ALERT_KEYS, alertKey, diffKey, STATEMENT_KEYS, statementPurchaseDay } from '../keys';
import { KIND, type SourceId } from '#lib/imports.ts';
import { installmentEndsMonth } from '../rules';
import { importSource } from '../sources';
import type { StatementLine } from './statement';

// Matches a Gmail credit-card alert with the statement line of the same purchase, in either order, so
// the purchase is one item: the alert item stores the line's key in `alias_key` (or the other way round).

/** An alert dated from MATCH_DAYS_BEFORE days before to MATCH_DAYS_AFTER days after a line can match it. */
const MATCH_DAYS_BEFORE = 3;
const MATCH_DAYS_AFTER = 1;
/** A pesos line matches an alert whose amount differs by at most this percentage (and a compatible merchant). */
const ARS_AMOUNT_TOLERANCE_PCT = 15;
/** The alert of a purchase in installments carries the total; it matches the cuota times N within this percentage. */
const INSTALLMENT_TOTAL_TOLERANCE_PCT = 1;
/** Uploaded statements (closing after the alert) an alert survives before "No apareció en el resumen". */
export const UNMATCHED_AFTER_STATEMENTS = 2;

/** The alert kinds a statement line can match; alerts of any other kind never show as unmatched. */
export const MATCHABLE_ALERT_KINDS = [KIND.cardPurchase];

const dayNumber = (ymd: string) => Date.parse(`${ymd}T00:00:00Z`) / DAY_MS;

type Side = {
	/** The local day: the alert's day, or the line's purchase day. */
	day: string;
	/** Positive minor units (the cuota for an installment line). */
	amount: number;
	/** Cleaned, lowercase merchant name. */
	merchant: string;
	/** Cuota as printed (`01/06`) of a statement side. */
	installment?: string | null;
	/** Cuotas (N) of an installment alert item, whose amount is its first cuota. */
	installments?: number | null;
};
type Candidate = Side & { id: string };

const commonPrefix = (a: string, b: string) => {
	let n = 0;
	while (n < a.length && n < b.length && a[n] === b[n]) n++;
	return n;
};

/** Whether `amount` differs from `expected` by at most `pct` percent of it. */
const within = (amount: number, expected: number, pct: number) =>
	Math.abs(amount - expected) * 100 <= pct * expected;

/** A cuota after the first one (`02/06`): only a first cuota, or a single payment, has an alert. */
const isLaterCuota = (installment: string | null | undefined) =>
	!!installment && !installment.startsWith('01/');

/**
 * The candidate that matches `subject` (an alert or a statement line; candidates are the other side),
 * or null. The first tier with a match wins: 1) installment `01/N`: the alert equals the cuota or the cuota
 * times N within 1%, or the alert item (first cuota of N cuotas) is that cuota within 1%; 2) the exact amount; 3) pesos only: within 15% and compatible merchant names (one a
 * prefix of the other). Inside a tier: the nearest day, then the longest common merchant prefix, then the
 * lowest id. Only `01/N` installment lines can match.
 */
function pickMatch<C extends Candidate>(
	subject: Side,
	subjectIs: 'alert' | 'line',
	currency: Currency,
	candidates: C[]
): C | null {
	let best: { c: C; key: [number, number, number] } | null = null;
	for (const c of candidates) {
		const [alert, line] = subjectIs === 'alert' ? [subject, c] : [c, subject];
		if (isLaterCuota(line.installment)) continue;
		const offset = dayNumber(alert.day) - dayNumber(line.day);
		if (offset < -MATCH_DAYS_BEFORE || offset > MATCH_DAYS_AFTER) continue;

		const n = Number(line.installment?.slice(3));
		const prefix = commonPrefix(alert.merchant, line.merchant);
		const compatible =
			prefix > 0 && prefix === Math.min(alert.merchant.length, line.merchant.length);
		const tier =
			line.installment &&
			(alert.amount === line.amount ||
				within(alert.amount, line.amount * n, INSTALLMENT_TOTAL_TOLERANCE_PCT) ||
				(alert.installments === n &&
					within(alert.amount, line.amount, INSTALLMENT_TOTAL_TOLERANCE_PCT)))
				? 1
				: alert.amount === line.amount
					? 2
					: currency === 'ARS' &&
						  compatible &&
						  within(alert.amount, line.amount, ARS_AMOUNT_TOLERANCE_PCT)
						? 3
						: 0;
		if (tier === 0) continue;

		const key: [number, number, number] = [tier, Math.abs(offset), -prefix];
		const order = best
			? key[0] - best.key[0] ||
				key[1] - best.key[1] ||
				key[2] - best.key[2] ||
				(c.id < best.c.id ? -1 : 1)
			: -1;
		if (order < 0) best = { c, key };
	}
	return best?.c ?? null;
}

/** Whether `key` is already an item's external key or alias key of the user (`mine` is their ownership filter). */
function keyTaken(mine: SQL, key: string): Promise<boolean> {
	return exists(
		db
			.select({ id: importItems.id })
			.from(importItems)
			.where(and(mine, or(eq(importItems.aliasKey, key), eq(importItems.externalKey, key))))
	);
}

const cleaned = (source: SourceId, merchant: string | null) =>
	importSource(source).merchantName(merchant).toLowerCase();

type StatementLineRow = { key: string; line: StatementLine; row: ImportRow };

/**
 * Before a statement's rows are inserted: matches each consumo line with a waiting alert item of the same
 * network (same currency), storing the line's key as the alert item's `alias_key`. A pending alert item
 * takes the line's amount; an approved or rejected one gets a "Diferencia con el resumen" row for the
 * difference. Returns the rows still to import (matched lines create nothing) and the difference rows.
 * A re-upload matches nothing new and its difference rows already exist.
 */
export async function matchStatement(
	userId: string,
	source: SourceId,
	closing: string,
	lines: StatementLineRow[]
): Promise<{ rows: ImportRow[]; diffs: ImportRow[] }> {
	const keys = lines.map((l) => l.key);
	const mine = canAccessOwn(userId, importItems);
	const existing = new Set<string>();
	const aliased = new Set<string>();
	for (const batch of batches(keys)) {
		const found = await db
			.select({ externalKey: importItems.externalKey, aliasKey: importItems.aliasKey })
			.from(importItems)
			.where(and(mine, eq(importItems.source, source), inArray(importItems.externalKey, batch)));
		for (const f of found) existing.add(f.externalKey);
		const viaAlias = await db
			.select({ aliasKey: importItems.aliasKey })
			.from(importItems)
			.where(and(mine, inArray(importItems.aliasKey, batch)));
		for (const f of viaAlias) aliased.add(f.aliasKey!);
	}

	// Only new debit lines can match: a credit line is a refund, and only the first cuota has an alert.
	const open = lines.filter(
		(l) =>
			!existing.has(l.key) &&
			!aliased.has(l.key) &&
			l.line.cents > 0 &&
			!isLaterCuota(l.line.installment)
	);
	const matched = new Set<string>();
	if (open.length > 0) {
		const days = open.map((l) => l.line.date).sort();
		const from = dayStart(addDays(days[0], -MATCH_DAYS_BEFORE))!;
		const to = dayStart(addDays(days[days.length - 1], MATCH_DAYS_AFTER + 1))!;
		const rows = await db
			.select({
				id: importItems.id,
				occurredAt: importItems.occurredAt,
				amount: importItems.amount,
				merchant: importItems.merchant,
				installments: importItems.installments,
				currency: financialAccounts.currency
			})
			.from(importItems)
			.innerJoin(financialAccounts, eq(financialAccounts.id, importItems.accountId))
			.where(
				and(
					mine,
					canAccessAccount(userId),
					eq(importItems.source, source),
					like(importItems.externalKey, ALERT_KEYS),
					inArray(importItems.kind, MATCHABLE_ALERT_KINDS),
					// A reversal's credit item is money back, never the purchase a statement line stands for.
					eq(importItems.isCredit, false),
					isNull(importItems.aliasKey),
					gte(importItems.occurredAt, from),
					lt(importItems.occurredAt, to)
				)
			);
		let pool = rows.map((r) => ({
			id: r.id,
			day: localDay(r.occurredAt),
			amount: r.amount,
			merchant: cleaned(source, r.merchant),
			installments: r.installments,
			currency: r.currency as Currency
		}));
		for (const l of open) {
			const found = pickMatch(
				{
					day: l.line.date,
					amount: l.line.cents,
					merchant: cleaned(source, l.line.reference),
					installment: l.line.installment
				},
				'line',
				l.line.currency,
				pool.filter((c) => c.currency === l.line.currency)
			);
			if (!found) continue;
			pool = pool.filter((c) => c.id !== found.id);
			const claimed = await db.transaction(async (tx) => {
				const [row] = await tx
					.update(importItems)
					.set({ aliasKey: l.key })
					.where(and(eq(importItems.id, found.id), mine, isNull(importItems.aliasKey)))
					.returning({
						id: importItems.id,
						installments: importItems.installments,
						recurringId: importItems.recurringId
					});
				if (!row) return false;
				// The cuotas run from the statement of the first one: the fixed payment ends N - 1 months after its closing (never earlier).
				if (row.installments && row.recurringId && l.line.installment?.startsWith('01/')) {
					const ends = installmentEndsMonth(closing, row.installments);
					await tx
						.update(recurringMovements)
						.set({ endsMonth: ends, updatedAt: new Date() })
						.where(
							and(
								eq(recurringMovements.id, row.recurringId),
								canAccessOwn(userId, recurringMovements),
								or(isNull(recurringMovements.endsMonth), lt(recurringMovements.endsMonth, ends))
							)
						);
				}
				// A pending alert item becomes what the statement says (the cuota, for an installment).
				await tx
					.update(importItems)
					.set({
						amount: l.line.cents,
						...(l.line.installment ? { installment: l.line.installment } : {})
					})
					.where(and(eq(importItems.id, found.id), mine, eq(importItems.status, 'pending')));
				return true;
			});
			// A lost claim: if the line is meanwhile an alias (or an item), it must not be imported again.
			if (claimed || (await keyTaken(mine, l.key))) matched.add(l.key);
		}
	}

	// Lines aliased now or in an earlier upload: a reviewed item keeps its amount, the difference is its own item.
	const diffs: ImportRow[] = [];
	const byKey = new Map(lines.map((l) => [l.key, l]));
	for (const batch of batches([...aliased, ...matched])) {
		const items = await db
			.select({
				aliasKey: importItems.aliasKey,
				status: importItems.status,
				amount: importItems.amount,
				accountId: importItems.accountId,
				merchant: importItems.merchant,
				rawDescription: importItems.rawDescription
			})
			.from(importItems)
			.where(and(mine, inArray(importItems.aliasKey, batch)));
		for (const item of items) {
			const line = byKey.get(item.aliasKey!)!;
			const d = line.line.cents - item.amount;
			if (item.status === 'pending' || d === 0) continue;
			diffs.push({
				accountId: item.accountId,
				externalKey: diffKey(line.key),
				kind: KIND.cardAdjustment,
				occurredAt: dayStart(closing)!,
				amount: Math.abs(d),
				isCredit: d < 0,
				sourceId: null,
				rawDescription: item.rawDescription,
				merchant: item.merchant
			});
		}
	}

	return {
		rows: lines.filter((l) => !matched.has(l.key) && !aliased.has(l.key)).map((l) => l.row),
		diffs
	};
}

/**
 * The reverse order: for alerts whose statement is already imported, the statement item (a purchase, or
 * the first cuota) of the same network, same currency and rule of matchStatement. The alert creates no
 * item: its key becomes the statement item's `alias_key` and `card_alerts.import_item_id` points at it.
 * Returns the message ids consumed. No difference item: the statement item already has the statement amount.
 */
export async function matchWaitingAlerts(
	userId: string,
	source: SourceId,
	alerts: {
		messageId: string;
		currency: Currency;
		amount: number;
		merchant: string;
		receivedAt: Date;
		installments?: number | null;
	}[]
): Promise<Set<string>> {
	const consumed = new Set<string>();
	if (alerts.length === 0) return consumed;
	const mine = canAccessOwn(userId, importItems);
	const earliest = alerts.map((a) => localDay(a.receivedAt)).sort()[0];
	const rows = await db
		.select({
			id: importItems.id,
			externalKey: importItems.externalKey,
			amount: importItems.amount,
			merchant: importItems.merchant,
			installment: importItems.installment,
			currency: financialAccounts.currency
		})
		.from(importItems)
		.innerJoin(financialAccounts, eq(financialAccounts.id, importItems.accountId))
		.where(
			and(
				mine,
				canAccessAccount(userId),
				eq(importItems.source, source),
				like(importItems.externalKey, STATEMENT_KEYS),
				inArray(importItems.kind, [KIND.cardPurchase, KIND.cardInstallment]),
				eq(importItems.isCredit, false),
				isNull(importItems.aliasKey),
				gte(importItems.occurredAt, dayStart(addDays(earliest, -MATCH_DAYS_BEFORE))!)
			)
		);
	let pool = rows.map((r) => ({
		id: r.id,
		day: statementPurchaseDay(r.externalKey),
		amount: r.amount,
		merchant: cleaned(source, r.merchant),
		installment: r.installment,
		currency: r.currency as Currency
	}));
	const sorted = [...alerts].sort((a, b) => a.receivedAt.getTime() - b.receivedAt.getTime());
	for (const a of sorted) {
		const found = pickMatch(
			{
				day: localDay(a.receivedAt),
				amount: a.amount,
				merchant: cleaned(source, a.merchant),
				installments: a.installments
			},
			'alert',
			a.currency,
			pool.filter((c) => c.currency === a.currency)
		);
		if (!found) continue;
		pool = pool.filter((c) => c.id !== found.id);
		const claimed = await db.transaction(async (tx) => {
			const [row] = await tx
				.update(importItems)
				.set({ aliasKey: alertKey(a.messageId) })
				.where(and(eq(importItems.id, found.id), mine, isNull(importItems.aliasKey)))
				.returning({ id: importItems.id });
			if (!row) return false;
			await tx
				.update(cardAlerts)
				.set({ importItemId: found.id })
				.where(and(canAccessOwn(userId, cardAlerts), eq(cardAlerts.gmailMessageId, a.messageId)));
			// The statement item stands for a purchase in cuotas: approving it creates the fixed payment.
			if (a.installments && a.installments > 1)
				await tx
					.update(importItems)
					.set({ installments: a.installments })
					.where(and(eq(importItems.id, found.id), mine, eq(importItems.status, 'pending')));
			return true;
		});
		if (claimed || (await keyTaken(mine, alertKey(a.messageId)))) consumed.add(a.messageId);
	}
	return consumed;
}

/**
 * Later cuotas (k/N, k >= 2) of a purchase whose first cuota became an approved installment item: each new
 * debit line is matched like its 01/N line (same rule, `pickMatch`) with those items, and takes their fixed
 * payment as `recurringId`, so its item is suggested (and auto-approved) as that month's payment.
 * Nothing leaves the pool: every cuota of one purchase links to the same item.
 */
export async function linkInstallmentLines(
	userId: string,
	source: SourceId,
	lines: StatementLineRow[]
): Promise<void> {
	const later = lines.filter((l) => l.line.cents > 0 && isLaterCuota(l.line.installment));
	if (later.length === 0) return;
	const mine = canAccessOwn(userId, importItems);
	const rows = await db
		.select({
			id: importItems.id,
			externalKey: importItems.externalKey,
			occurredAt: importItems.occurredAt,
			amount: importItems.amount,
			merchant: importItems.merchant,
			installments: importItems.installments,
			recurringId: importItems.recurringId,
			currency: financialAccounts.currency
		})
		.from(importItems)
		.innerJoin(financialAccounts, eq(financialAccounts.id, importItems.accountId))
		.where(
			and(
				mine,
				canAccessAccount(userId),
				eq(importItems.source, source),
				eq(importItems.status, 'approved'),
				eq(importItems.isCredit, false),
				isNotNull(importItems.installments),
				isNotNull(importItems.recurringId)
			)
		);
	const pool = rows.map((r) => ({
		id: r.id,
		// An alert item stands on the alert's day; a statement item (alert came later) on its purchase day.
		day: r.externalKey.startsWith(alertKey(''))
			? localDay(r.occurredAt)
			: statementPurchaseDay(r.externalKey),
		amount: r.amount,
		merchant: cleaned(source, r.merchant),
		installments: r.installments,
		recurringId: r.recurringId,
		currency: r.currency as Currency
	}));
	for (const l of later) {
		const n = Number(l.line.installment!.slice(3));
		const found = pickMatch(
			{
				day: l.line.date,
				amount: l.line.cents,
				merchant: cleaned(source, l.line.reference),
				installment: `01/${l.line.installment!.slice(3)}`
			},
			'line',
			l.line.currency,
			pool.filter((c) => c.currency === l.line.currency && c.installments === n)
		);
		if (found) l.row.recurringId = found.recurringId;
	}
}
