import type { Cookies } from '@sveltejs/kit';
import { toCurrency, type Currency } from '#lib/money.ts';

/** Cookie holding the user's single-currency preference (read with `preferredCurrency`). */
export const CURRENCY_COOKIE = 'currency';

/** The stored preference: anything but `USD` (including a missing or unknown cookie value) is the default currency. */
export function preferredCurrency(cookies: Cookies): Currency {
	return toCurrency(cookies.get(CURRENCY_COOKIE));
}
