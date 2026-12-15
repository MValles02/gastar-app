import { and, eq, isNotNull } from 'drizzle-orm';
import { RECENT_SESSION_MS } from '#lib/server/constants.ts';
import { canAccessOwn } from './access';
import { db } from './db';
import { exists } from './db/sql';
import { account } from './db/schema';

export const GOOGLE_PROVIDER_ID = 'google';
export const CREDENTIAL_PROVIDER_ID = 'credential';

/** Whether the user signs in with this provider (a credential account counts only with a password set). */
export const hasProvider = (userId: string, providerId: string) =>
	exists(
		db
			.select({ id: account.id })
			.from(account)
			.where(
				and(
					canAccessOwn(userId, account),
					eq(account.providerId, providerId),
					providerId === CREDENTIAL_PROVIDER_ID ? isNotNull(account.password) : undefined
				)
			)
	);

/** The claims of an ID token (its payload, signature not checked), or null when malformed. */
export function idTokenClaims(idToken: string): Record<string, unknown> | null {
	try {
		return JSON.parse(Buffer.from(idToken.split('.')[1] ?? '', 'base64url').toString('utf8'));
	} catch {
		return null;
	}
}

function isRecentSession(session: { createdAt: Date | string } | null): boolean {
	return !!session && Date.now() - new Date(session.createdAt).getTime() <= RECENT_SESSION_MS;
}

export type ReauthMode = 'password' | 'recent' | 'stale';

/** How the user proves identity for a sensitive action: password, a recent sign-in, or a fresh Google sign-in. */
export async function reauthMode(
	userId: string,
	session: { createdAt: Date | string } | null
): Promise<ReauthMode> {
	if (await hasProvider(userId, CREDENTIAL_PROVIDER_ID)) return 'password';
	return isRecentSession(session) ? 'recent' : 'stale';
}
