import { es } from './copy/es';
import { LOCALE } from './locale';

export const CURRENCIES = ['ARS', 'USD'] as const;
export type Currency = (typeof CURRENCIES)[number];

/** Spanish plural name used in running copy ("en pesos", "en dólares"). */
export const CURRENCY_NAME: Record<Currency, string> = es.common.currencyName;

/** Capitalised name used as a label (pickers, tabs, group headings, detail rows). */
export const CURRENCY_LABEL: Record<Currency, string> = es.common.currencyLabel;

/** Currency choices in display order, for segmented controls and filter drawers. */
export const CURRENCY_OPTIONS: { value: Currency; label: string }[] = CURRENCIES.map((value) => ({
	value,
	label: CURRENCY_LABEL[value]
}));

/** Currency a user starts in (Home, lists, filters) and the first of CURRENCIES. */
export const DEFAULT_CURRENCY: Currency = 'ARS';

/** Symbol printed before an amount; no space after it. */
export const CURRENCY_SYMBOL = { ARS: '$', USD: 'US$' } as const satisfies Record<Currency, string>;

export const isCurrency = (value: unknown): value is Currency =>
	CURRENCIES.some((c) => c === value);

/** Exchange rates are quoted in this currency ("US$1 = $X"). */
export const RATE_CURRENCY = 'ARS' satisfies Currency;

/** Narrows a stored or posted value to a Currency: 'USD' is USD, anything else the default currency. */
export const toCurrency = (value: unknown): Currency =>
	isCurrency(value) ? value : DEFAULT_CURRENCY;

const intFmt = new Intl.NumberFormat(LOCALE);

/** Smallest unit shown and entered, in cents: whole pesos in ARS, the cent in USD. */
const currencyStep = (currency: Currency) => (currency === 'ARS' ? 100 : 1);

/** `cents` rounded half up to the currency step (whole pesos in ARS; USD cents are unchanged). */
export const roundToStep = (cents: number, currency: Currency) => {
	const step = currencyStep(currency);
	return Math.floor((cents + step / 2) / step) * step;
};

/** `cents` as `formatMoney` shows it (whole pesos in ARS, half away from zero), with its sign. */
const asShown = (cents: number, currency: Currency) => {
	const step = currencyStep(currency);
	return Math.sign(cents) * Math.round(Math.abs(cents) / step) * step;
};

/**
 * What has to be added to `balance` for it to be `actual`: 0 when `actual` is the balance as shown (the
 * hidden cents of a balance in pesos are not a difference), else the exact cents.
 */
export const balanceGap = (balance: number, actual: number, currency: Currency) =>
	asShown(balance, currency) - actual === 0 ? 0 : actual - balance;

/** Unsigned display ("$1.234", "US$1.234,56"; no space after the symbol): direction is shown by colour, never by a sign. */
export function formatMoney(cents: number, currency: Currency): string {
	const abs = Math.abs(asShown(cents, currency));
	const int = intFmt.format(Math.trunc(abs / 100));
	const dec = currency === 'USD' ? `,${String(abs % 100).padStart(2, '0')}` : '';
	return `${CURRENCY_SYMBOL[currency]}${int}${dec}`;
}

/** The money tone of a signed amount: green positive, red negative, neutral zero. */
export const signTone = (cents: number) =>
	cents > 0 ? 'income' : cents < 0 ? 'expense' : 'neutral';

/** The money tone of a balance: red when negative, neutral otherwise (zero and positive). */
export const balanceTone = (cents: number) => (cents < 0 ? 'expense' : 'neutral');

/** ARS amounts (and exchange rates, which are in ARS) are whole pesos; USD may have cents. */
export const isWholeFor = (cents: number, currency: Currency) =>
	cents % currencyStep(currency) === 0;

/** True for a usable exchange rate: positive and whole pesos (integer hundredths of "US$1 = $X"). */
export const isValidRate = (rate: number | null): rate is number =>
	rate !== null && rate > 0 && isWholeFor(rate, RATE_CURRENCY);

const AMOUNT_RE = /^(-?)(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?$/;
/** Integer digits accepted by parseAmount; keeps the cents within Number.MAX_SAFE_INTEGER. */
const MAX_INT_DIGITS = 13;

/** Parses es-AR user input ("-1.234,56") into integer cents; null when invalid. */
export function parseAmount(input: string): number | null {
	const m = AMOUNT_RE.exec(input.trim());
	if (!m) return null;
	const int = m[2].replaceAll('.', '');
	if (int.length > MAX_INT_DIGITS) return null;
	const cents = Number(int) * 100 + Number((m[3] ?? '').padEnd(2, '0'));
	return cents === 0 ? 0 : m[1] ? -cents : cents;
}

export const isPositiveAmount = (input: string) => (parseAmount(input) ?? 0) > 0;

/**
 * Cents to an editable string with "." thousands grouping: "-1.234" (whole ARS) or "-1.234,56".
 * Never rounds, so editing shows the exact stored value; round-trips with parseAmount.
 */
export function formatAmountInput(cents: number, currency: Currency): string {
	const abs = Math.abs(cents);
	const dec = currency === 'ARS' && abs % 100 === 0 ? '' : `,${String(abs % 100).padStart(2, '0')}`;
	const int = String(Math.trunc(abs / 100)).replace(/\B(?=(\d{3})+$)/g, '.');
	return `${cents < 0 ? '-' : ''}${int}${dec}`;
}

/**
 * Converts integer cents between currencies at `rate` (integer hundredths of "US$1 = $X"),
 * rounding half up (to whole pesos into ARS), BigInt only; half-up holds for amount, rate >= 0
 * (callers guarantee > 0). Null when the result exceeds Number.MAX_SAFE_INTEGER.
 */
export function convertAmount(
	amount: number,
	rate: number,
	from: Currency,
	to: Currency
): number | null {
	if (from === to) return amount;
	const a = BigInt(amount);
	const r = BigInt(rate);
	const out = from === 'USD' ? ((a * r + 5000n) / 10000n) * 100n : (2n * a * 100n + r) / (2n * r);
	return out > BigInt(Number.MAX_SAFE_INTEGER) ? null : Number(out);
}

/**
 * Converts what the user typed (es-AR amount and rate strings) between currencies; null when
 * either is invalid or not positive. Unlike isValidRate, a fractional-peso rate still converts.
 */
export function convertInput(
	amount: string,
	rate: string,
	from: Currency,
	to: Currency
): number | null {
	const a = parseAmount(amount);
	const r = parseAmount(rate);
	if (a === null || a <= 0 || r === null || r <= 0) return null;
	return convertAmount(a, r, from, to);
}
