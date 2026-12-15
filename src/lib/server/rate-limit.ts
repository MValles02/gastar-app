// Better Auth's built-in limiter only covers HTTP requests, not direct auth.api calls, so form
// actions use these per-bucket counters. They live in Better Auth's `rate_limit` table (its own
// rows are keyed by IP + path; ours start with `app:`), so they survive deploys and are shared by
// every running container.
import { and, eq, gt, lt, sql } from 'drizzle-orm';
import { RATE_LIMITS } from '#lib/server/constants.ts';
import { db } from './db';
import { rateLimit } from './db/schema';

/** Better Auth takes the window in seconds. */
const rule = ({ max, windowMs }: { max: number; windowMs: number }) => ({
	window: windowMs / 1000,
	max
});

/** Better Auth's `rateLimit.customRules`: its HTTP endpoints, on the Better Auth buckets above. */
export const BETTER_AUTH_RULES = {
	'/sign-in/email': rule(RATE_LIMITS.signIn),
	'/send-verification-email': rule(RATE_LIMITS.resendHttp),
	'/request-password-reset': rule(RATE_LIMITS.resetRequestHttp),
	'/sign-up/email': rule(RATE_LIMITS.signUp),
	'/verify-email': rule(RATE_LIMITS.verifyEmail),
	'/sign-in/social': rule(RATE_LIMITS.oauthStart),
	'/callback/*': rule(RATE_LIMITS.oauthCallback)
};

/**
 * A row untouched for the longest window counts in no bucket, ours or Better Auth's (its windows
 * come from RATE_LIMITS too, and its built-in ones are shorter), so it can be deleted.
 */
const MAX_WINDOW_MS = Math.max(...Object.values(RATE_LIMITS).map((limit) => limit.windowMs));
/** Share of `record` calls that also delete stale rows. */
const SWEEP_CHANCE = 0.01;

type Bucket = keyof typeof RATE_LIMITS;

const rowKey = (bucket: Bucket, key: string) => `app:${bucket}:${key}`;

/*
 * Fixed windows: on our rows `last_request` holds the window's start (epoch ms), not the last hit.
 * A window of `windowMs` allows `max` hits; the first hit after it ends starts a new one at 1.
 */

/** Hits in the current window. */
async function hitCount(bucket: Bucket, key: string, now: number): Promise<number> {
	const [row] = await db
		.select({ count: rateLimit.count })
		.from(rateLimit)
		.where(
			and(
				eq(rateLimit.key, rowKey(bucket, key)),
				gt(rateLimit.lastRequest, now - RATE_LIMITS[bucket].windowMs)
			)
		);
	return row?.count ?? 0;
}

export async function isBlocked(bucket: Bucket, key: string, now = Date.now()): Promise<boolean> {
	return (await hitCount(bucket, key, now)) >= RATE_LIMITS[bucket].max;
}

/** Records one hit in one statement (no read-then-write race) and returns the window's hits. */
export async function record(bucket: Bucket, key: string, now = Date.now()): Promise<number> {
	if (Math.random() < SWEEP_CHANCE) {
		await db.delete(rateLimit).where(lt(rateLimit.lastRequest, now - MAX_WINDOW_MS));
	}
	const expired = sql`${rateLimit.lastRequest} <= ${now - RATE_LIMITS[bucket].windowMs}`;
	const [row] = await db
		.insert(rateLimit)
		.values({ id: crypto.randomUUID(), key: rowKey(bucket, key), count: 1, lastRequest: now })
		.onConflictDoUpdate({
			target: rateLimit.key,
			set: {
				count: sql`case when ${expired} then 1 else ${rateLimit.count} + 1 end`,
				lastRequest: sql`case when ${expired} then ${now} else ${rateLimit.lastRequest} end`
			}
		})
		.returning({ count: rateLimit.count });
	return row.count;
}

/**
 * Policies in this app:
 * (a) count every attempt: `rateLimited`.
 * (b) count only failures (login, change password, delete account; a wrong password counts, success
 *     does not): `isBlocked` up front, `record` on failure.
 * (c) count attempts that pass validation (sign-up, statement upload): `isBlocked` up front,
 *     `record` after validation.
 * (d) forgot-password: check both buckets, then record both even when blocked.
 */

/**
 * Policy (a): records one hit and returns true if it is over the limit. Atomic, so concurrent
 * requests (from any container) cannot all slip under it; blocked hits are counted but, with fixed
 * windows, do not extend the block.
 */
export async function rateLimited(bucket: Bucket, key: string, now = Date.now()): Promise<boolean> {
	return (await record(bucket, key, now)) > RATE_LIMITS[bucket].max;
}
