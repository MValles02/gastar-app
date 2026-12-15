import { isNull, lt, or, sql, type AnyColumn } from 'drizzle-orm';
import { pgErrorCode } from '../db/errors';

// What the automatic syncs (Mercado Pago, Gmail) share: the DB lease, log-safe errors, the access token
// refresh and the scheduler loop.

/** A sync holds its lease this long without renewing it; a later one may take over. */
const LEASE_MINUTES = 15;
const LEASE_MS = LEASE_MINUTES * 60_000;

/** First scheduled run after a start. */
export const START_DELAY_MS = 60_000;

export const leaseFree = (runningSince: AnyColumn) =>
	or(
		isNull(runningSince),
		lt(runningSince, sql`now() - interval '${sql.raw(String(LEASE_MINUTES))} minutes'`)
	);

export const leaseActive = (since: Date | null | undefined) =>
	!!since && Date.now() - since.getTime() < LEASE_MS;

/** Log-safe failure detail: PG error code or error name, never messages. */
export const errorDetail = (e: unknown) => pgErrorCode(e) ?? (e as Error)?.name ?? 'unknown';

/** A held sync lease: `run` syncs and then releases it; a caller that does not run must `release`. Neither throws. */
export type SyncLease = { run: () => Promise<void>; release: () => Promise<void> };

/**
 * The one way an automatic sync holds its DB lease: `take` claims it and returns what the run needs (null
 * when the source is off or another sync holds it; a DB error is logged and counts as held), `execute` runs
 * the sync (it never throws) and `free` clears the lease. A failed `free` is logged and leaves the lease to
 * expire after LEASE_MINUTES.
 */
export async function takeLease<T>(
	tag: string,
	take: () => Promise<T | null | undefined>,
	execute: (lease: T) => Promise<void>,
	free: (lease: T) => Promise<unknown>
): Promise<SyncLease | null> {
	const logDb = (e: unknown) => console.error(`${tag} sync failed: db`, errorDetail(e));
	let lease: T | null | undefined;
	try {
		lease = await take();
	} catch (e) {
		logDb(e);
		return null;
	}
	if (!lease) return null;
	const held = lease;
	const release = () => free(held).then(() => undefined, logDb);
	return { run: () => execute(held).then(release), release };
}

type TokenSource = {
	getAccessToken: (userId: string) => Promise<{ token: string; expiresAt: Date } | null>;
	refreshConnection: (userId: string) => Promise<'ok' | 'reconnect' | 'error'>;
	/** Refresh ahead of expiry when the token expires within this window. */
	windowMs: number;
	/** The source's sync error for a code. */
	fail: (code: 'reconnect' | 'network') => Error;
};

/**
 * The user's access token, refreshed when it expires within `windowMs`, and `refresh` for a token that died
 * early (a 401). Throws `fail('reconnect')` when the link must be redone, `fail('network')` when the
 * provider is unreachable and the stored token already expired.
 */
export async function freshToken(
	userId: string,
	{ getAccessToken, refreshConnection, windowMs, fail }: TokenSource
): Promise<{ token: string; refresh: () => Promise<string> }> {
	const reconnects = new WeakSet<object>();
	const reconnect = () => {
		const e = fail('reconnect');
		reconnects.add(e);
		return e;
	};
	const refresh = async () => {
		const outcome = await refreshConnection(userId);
		if (outcome === 'reconnect') throw reconnect();
		if (outcome === 'error') throw fail('network');
		const fresh = await getAccessToken(userId);
		if (!fresh) throw reconnect();
		return fresh.token;
	};
	const stored = await getAccessToken(userId);
	if (!stored) throw fail('reconnect');
	let token = stored.token;
	if (stored.expiresAt.getTime() < Date.now() + windowMs) {
		try {
			token = await refresh();
		} catch (e) {
			// Provider unreachable: the current token may still work until it expires.
			if (reconnects.has(e as object) || stored.expiresAt.getTime() <= Date.now()) throw e;
		}
	}
	return { token, refresh };
}

/**
 * Runs `run` for every user `users` lists, one after another. Never throws; one user failing does not stop
 * the rest. Logs only `<tag> sync failed: <code>` with errorDetail.
 */
export async function runEach(
	users: () => Promise<string[]>,
	run: (userId: string) => Promise<unknown>,
	tag: string
): Promise<void> {
	let list: string[];
	try {
		list = await users();
	} catch (e) {
		console.error(`${tag} sync failed: db`, errorDetail(e));
		return;
	}
	for (const userId of list) {
		try {
			await run(userId);
		} catch (e) {
			console.error(`${tag} sync failed: network`, errorDetail(e));
		}
	}
}
