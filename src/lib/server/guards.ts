import { error, redirect } from '@sveltejs/kit';
import { isUuid } from './db/util';
import { requestEvent } from './request-memo';

/** The signed-out policy: GET/HEAD go to /login, anything else gets a 401. */
export function rejectSignedOut(method: string): never {
	if (method === 'GET' || method === 'HEAD') redirect(303, '/login');
	error(401, 'Unauthorized');
}

/**
 * The signed-in user for a route under (app). hooks.server.ts already rejects signed-out requests there,
 * so the fallback is unreachable; it applies the same policy.
 */
export function requireUser(locals: App.Locals): NonNullable<App.Locals['user']> {
	return locals.user ?? rejectSignedOut(requestEvent().request.method);
}

/** A detail route's 404: `notFound()` throws it; `requireId(id)` throws it for a malformed id, before any query. */
export type Guards = ReturnType<typeof notFoundHelpers>;

export function notFoundHelpers(message: string) {
	const notFound = (): never => error(404, message);
	const requireId = (id: string) => {
		if (!isUuid(id)) notFound();
	};
	return { notFound, requireId };
}

/**
 * The URL of a posted same-origin return path, or null. Absolute and
 * protocol-relative URLs, another origin and dot segments that normalize to `//host` are rejected, so
 * no action can be turned into an open redirect.
 */
export function sameOriginUrl(value: unknown, base: URL): URL | null {
	if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//')) return null;
	try {
		const url = new URL(value, base);
		return url.origin === base.origin && !url.pathname.startsWith('//') ? url : null;
	} catch {
		return null;
	}
}
