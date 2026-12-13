import { defineEnvVars } from '@sveltejs/kit/env';

// Every variable the server reads, with its own rules (checked at startup in every environment).
// None is required here: what production needs, and the all-or-none groups, are `checkEnv`'s
// (src/lib/server/env-check.ts).
const optional = { schema: (value: string | undefined) => value };

const rule = (check: (value: string) => string | null) => ({
	schema: (value: string | undefined) => {
		const problem = value ? check(value) : null;
		if (problem) throw new Error(problem);
		return value;
	}
});

/** AES-256 key of stored OAuth tokens. */
const tokenKey = rule((v) =>
	Buffer.from(v, 'base64').length === 32 ? null : 'must be base64 of 32 bytes'
);

/** Whole units between automatic syncs: `fallback` when unset, 0 = off, null when invalid (the sync stays off). */
const interval = (fallback: number) => ({
	schema: (value: string | undefined) => {
		const n = value ? Number(value) : fallback;
		return Number.isInteger(n) && n >= 0 ? n : null;
	}
});

export const variables = defineEnvVars({
	ADDRESS_HEADER: rule((v) =>
		v.toLowerCase() === 'cf-connecting-ip' ? null : 'must be CF-Connecting-IP'
	),
	BETTER_AUTH_SECRET: rule((v) => (v.length >= 32 ? null : 'is shorter than 32 chars')),
	BETTER_AUTH_URL: optional,
	DATABASE_URL: optional,
	EMAIL_FROM: optional,
	GIT_SHA: optional,
	GOOGLE_CLIENT_ID: optional,
	GOOGLE_CLIENT_SECRET: optional,
	GOOGLE_DISCOVERY_URL: optional,
	GMAIL_API_BASE_URL: optional,
	GMAIL_AUTH_BASE_URL: optional,
	GMAIL_CLIENT_ID: optional,
	GMAIL_CLIENT_SECRET: optional,
	GMAIL_SYNC_INTERVAL_MINUTES: interval(15),
	GMAIL_TOKEN_KEY: tokenKey,
	MP_API_BASE_URL: optional,
	MP_AUTH_BASE_URL: optional,
	MP_CLIENT_ID: optional,
	MP_CLIENT_SECRET: optional,
	MP_REPORT_POLL_MS: optional,
	MP_REPORT_TIMEOUT_MS: optional,
	MP_SYNC_INTERVAL_HOURS: interval(1),
	MP_TOKEN_KEY: tokenKey,
	RESEND_API_KEY: optional,
	SIGNUP_OPEN: optional
});
