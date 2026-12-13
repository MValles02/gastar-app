import type { Currency } from '#lib/money.ts';
import { canAccessOwn } from '../access';
import { accountOption, getAccount, listAccounts } from '../accounts/queries';
import { db } from '../db';
import { isUuid } from '../db/util';
import { importCards } from '../db/schema';
import { exists } from '../db/sql';
import { sourceStatus } from './automatic';
import { getGaliciaConnection } from './galicia/connection';
import { pendingImportCount } from './store';

/** True when `accountId` is one of the user's active accounts of that currency: the only ones an import source can feed. */
export async function isActiveAccountIn(userId: string, currency: Currency, accountId: string) {
	if (!isUuid(accountId)) return false;
	const [a] = await getAccount(userId, accountId);
	return a?.currency === currency && a.archivedAt === null;
}

/**
 * The home imports pill: pending items in both currencies, for a user with a source set up (Mercado
 * Pago linked, also while a reconnect is pending, a Banco Galicia account chosen, or Gmail linked with
 * at least one configured card); else null.
 */
export async function importsPending(userId: string): Promise<number | null> {
	const [status, galicia] = await Promise.all([sourceStatus(userId), getGaliciaConnection(userId)]);
	const l = linkedSources(status, galicia);
	return l.mp || l.galicia || (l.gmail && (await hasGmailCards(userId)))
		? await pendingImportCount(userId)
		: null;
}

/** Which import sources the user has set up: Mercado Pago once it feeds an account (also while a reconnect is pending), Banco Galicia once its pesos account is chosen, Gmail once linked. */
export const linkedSources = (
	status: Awaited<ReturnType<typeof sourceStatus>>,
	galicia: Awaited<ReturnType<typeof getGaliciaConnection>>
) => ({
	mp: !!status.mp?.accountId,
	galicia: !!galicia?.arsAccountId,
	gmail: !!status.gmail?.state
});

/** The user's active pesos and dollar accounts as picker options. */
export async function currencyAccountOptions(userId: string) {
	const [ars, usd] = await Promise.all([
		listAccounts(userId, { currency: 'ARS' }),
		listAccounts(userId, { currency: 'USD' })
	]);
	return { arsAccounts: ars.map(accountOption), usdAccounts: usd.map(accountOption) };
}

const hasGmailCards = (userId: string) =>
	exists(
		db.select({ id: importCards.id }).from(importCards).where(canAccessOwn(userId, importCards))
	);
