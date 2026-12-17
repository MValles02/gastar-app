import { es } from '#lib/copy/es.ts';
import {
	CARD_NETWORK,
	CARD_NETWORKS,
	KIND,
	SOURCE,
	type Kind,
	type SourceId
} from '#lib/imports.ts';

/** Kinds whose items come from payments/search; their latest date is where the next search starts. */
export const PAYMENT_KINDS: Kind[] = [KIND.payment, KIND.accountFund, KIND.refund];

type KindSpec = {
	/** Title when the item has no counterparty or merchant (else the raw description). */
	title?: string | { credit: string; debit: string };
	/** The title is "<title> · <who>" when there is a who. */
	titleWithWho?: true;
	/** Rules are never learned from this kind (`never`), or only from its debits (`debit`). */
	learns?: 'never' | 'debit';
	/** The kind itself is a rule key: always, only for credits, or only to look up (never remembered). */
	kindKey?: 'always' | 'credit' | 'lookup';
	/** Defaults to a transfer between own accounts. */
	transfer?: true;
	/** The default type is a guess: the page asks for a review. */
	review?: true;
};

type SourceSpec = {
	label: string;
	/** Re-importing an existing key: leave it (`skip`) or refresh it while it is still pending (`update`). */
	conflict: 'skip' | 'update';
	/** Items carry a time of day; otherwise only a day. */
	timed: boolean;
	/** The stable name of a merchant text: the title and the merchant rule key. */
	merchantName: (merchant: string | null) => string;
	kinds: Partial<Record<Kind, KindSpec>>;
};

/**
 * The stable name of a card statement reference, in its original casing ('' when nothing is left).
 * Drops: leading Visa markers (*, K, E); an embedded "USD 1.234,56" amount; NN/NN installment tokens;
 * a leading "MERPAGO*"; a trailing run of 3+ masking lowercase x (Visa alerts: "MABERONxxxx");
 * trailing per-transaction codes (5+ digits, or letters+digits of 6+ chars; a code glued to 3+ letters
 * keeps the letters). The last remaining token is always kept. Trailing whitespace and , ; : * - / go;
 * a trailing period and inner punctuation stay.
 */
function cardMerchantName(reference: string | null): string {
	const text = (reference ?? '')
		.trim()
		.replace(/^(?:[*KE]\s+)+/, '')
		.replace(/\s*USD\s*\d[\d.]*,\d{2}/gi, '')
		.replace(/(^|\s)\d{2}\/\d{2}(?=\s|$)/g, '$1')
		.replace(/^\s*MERPAGO\s*\*\s*/i, '')
		.replace(/(?<=\S)x{3,}$/, '');
	const tokens = text.split(/\s+/).filter(Boolean);
	while (tokens.length > 1) {
		const last = tokens[tokens.length - 1];
		const glued = /^([A-Za-z]{3,})\d{5,}$/.exec(last);
		if (glued) {
			tokens[tokens.length - 1] = glued[1];
			break;
		}
		if (/^\d{5,}$/.test(last) || /^(?=.*\d)(?=.*[A-Za-z])[A-Za-z0-9]{6,}$/.test(last)) tokens.pop();
		else break;
	}
	return tokens.join(' ').replace(/[\s,;:*\-/]+$/, '');
}

const cardKinds: SourceSpec['kinds'] = {
	// A credit line is a reversed purchase: learning from it would overwrite the purchase's rule.
	[KIND.cardPurchase]: { learns: 'debit' },
	[KIND.cardInstallment]: { learns: 'debit' },
	[KIND.cardTaxes]: { title: 'Impuestos y percepciones', kindKey: 'always' },
	// The difference between a card alert and its statement line: a debit reuses the merchant's rule, a credit waits.
	[KIND.cardAdjustment]: {
		title: 'Diferencia con el resumen',
		titleWithWho: true,
		learns: 'debit'
	},
	// A credit alert whose type is not a purchase (STORED_TYPE in card-alert.ts) is only a guess: it asks
	// for a review and learns nothing.
	[KIND.other]: { review: true, learns: 'never' }
};

const card = (label: string): SourceSpec => ({
	label,
	conflict: 'skip',
	timed: false,
	merchantName: cardMerchantName,
	kinds: cardKinds
});

// Gmail alerts of a debit card, timed. A type other than a purchase (STORED_TYPE in card-alert.ts) is only
// a guess: it asks for a review and learns nothing, so no rule suggests it and it is never auto-approved.
const debitCard = (label: string): SourceSpec => ({
	...card(label),
	timed: true,
	kinds: {
		[KIND.cardPurchase]: cardKinds[KIND.cardPurchase],
		[KIND.other]: cardKinds[KIND.other]
	}
});

/**
 * What each import source (Mercado Pago, a Banco Galicia card network) says about its items: the kinds it
 * produces, how a merchant is named, how its dates read and how a re-import treats an existing item.
 * Everything that varies by source or kind lives here; callers ask, they never compare literals.
 */
const SOURCES = {
	[SOURCE.mercadoPago]: {
		label: es.imports.sourceLabels.mercadoPago,
		conflict: 'update',
		timed: true,
		merchantName: (m) => m?.trim() ?? '',
		kinds: {
			[KIND.payment]: {
				title: { credit: es.imports.kindTitles.received, debit: es.imports.kindTitles.payment }
			},
			// A refund reverses its payment: learning from it would overwrite the payment's rule.
			[KIND.refund]: { title: es.imports.kindTitles.refund, titleWithWho: true, learns: 'never' },
			// A net-negative yield day must not share (and overwrite) the rule learned from the usual positive ones.
			[KIND.yield]: { title: es.imports.kindTitles.yield, kindKey: 'credit' },
			// Payouts vary too much for one rule over the whole kind to be worth remembering.
			[KIND.payout]: { title: es.imports.kindTitles.payout, kindKey: 'lookup', transfer: true },
			[KIND.merchantPayout]: { title: es.imports.kindTitles.merchantPayout, kindKey: 'lookup' },
			[KIND.accountFund]: {
				title: es.imports.kindTitles.accountFund,
				kindKey: 'always',
				transfer: true
			},
			[KIND.other]: { review: true }
		}
	}
} as Record<SourceId, SourceSpec>;
for (const n of CARD_NETWORKS) {
	const { credit, debit } = CARD_NETWORK[n];
	SOURCES[credit.source] = card(credit.label);
	if (debit) SOURCES[debit.source] = debitCard(debit.label);
}

export const importSource = (source: SourceId): SourceSpec => SOURCES[source];

export const kindSpec = (source: SourceId, kind: Kind): KindSpec =>
	importSource(source).kinds[kind] ?? {};
