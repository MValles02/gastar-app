import type { RequestHandler } from './$types';

const MAX_BODY_BYTES = 8 * 1024;

/** Logs a CSP report (truncated) and always answers 204; oversized bodies are dropped unread. */
export const POST: RequestHandler = async ({ request }) => {
	if (Number(request.headers.get('content-length') ?? 0) <= MAX_BODY_BYTES) {
		const body = await request.text().catch(() => '');
		console.warn(`csp-violation ${JSON.stringify(body.slice(0, 1000))}`);
	}
	return new Response(null, { status: 204 });
};
