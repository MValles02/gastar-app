import { GMAIL_VARS } from './imports/gmail/env';

/** Real client IP header behind Cloudflare; ADDRESS_HEADER (adapter-node) must name it too (src/env.ts). */
export const CLIENT_IP_HEADER = 'cf-connecting-ip';

const REQUIRED = [
	'BETTER_AUTH_SECRET',
	'BETTER_AUTH_URL',
	'DATABASE_URL',
	'ORIGIN',
	'ADDRESS_HEADER',
	'RESEND_API_KEY',
	'EMAIL_FROM'
];

/**
 * Features whose vars are set together or not at all: a partial set fails startup instead of leaving the
 * feature off. The Mercado Pago link is not one: a partial set only leaves it off.
 */
const ALL_OR_NONE: (readonly string[])[] = [
	GMAIL_VARS,
	['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET']
];

/** Production only: throws listing the names (never values) of missing vars and partial groups. Per-variable rules live in src/env.ts. */
export function checkEnv(env: Record<string, string | undefined>): void {
	const problems = REQUIRED.filter((name) => !env[name]).map((name) => `${name} is missing`);
	for (const vars of ALL_OR_NONE)
		if (new Set(vars.map((name) => !!env[name])).size > 1)
			problems.push(`set all of ${vars.join(', ')} or none`);
	if (problems.length) throw new Error(`Invalid environment: ${problems.join('; ')}`);
}
