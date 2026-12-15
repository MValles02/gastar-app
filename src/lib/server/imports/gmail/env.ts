import * as env from '$app/env/private';

/** The Gmail link's env vars: all or none (checkEnv). */
export const GMAIL_VARS = ['GMAIL_CLIENT_ID', 'GMAIL_CLIENT_SECRET', 'GMAIL_TOKEN_KEY'] as const;

/** Google's OAuth authorization root; overridden in tests only. */
export const gmailAuthBaseUrl = () => env.GMAIL_AUTH_BASE_URL || 'https://accounts.google.com';

/**
 * Google's token and revoke endpoints root; overridden in tests only. The Gmail API calls of the sync
 * use the same override (gmailDataBaseUrl), so the fake serves them too.
 */
export const gmailApiBaseUrl = () => env.GMAIL_API_BASE_URL || 'https://oauth2.googleapis.com';

/** The Gmail API root of the sync: the same test override as the tokens, another real host. */
export const gmailDataBaseUrl = () => env.GMAIL_API_BASE_URL || 'https://gmail.googleapis.com';
