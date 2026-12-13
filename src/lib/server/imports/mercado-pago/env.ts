import * as env from '$app/env/private';

/** The Mercado Pago link's env vars: it is on when all are set. */
export const MP_VARS = ['MP_CLIENT_ID', 'MP_CLIENT_SECRET', 'MP_TOKEN_KEY'] as const;

/** Mercado Pago's API root; overridden in tests only. */
export const mpApiBaseUrl = () => env.MP_API_BASE_URL || 'https://api.mercadopago.com';

/** Milliseconds between report-ready checks; tests shorten it. */
export const reportPollMs = () => Number(env.MP_REPORT_POLL_MS) || 15_000;

/** Milliseconds to wait for a report before giving up; tests shorten it. */
export const reportTimeoutMs = () => Number(env.MP_REPORT_TIMEOUT_MS) || 5 * 60_000;
