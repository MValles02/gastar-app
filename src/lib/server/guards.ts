import { error } from '@sveltejs/kit';
import { isUuid } from './db/util';

/** The signed-in user for a route under (app); hooks.server.ts already rejects signed-out requests there. */
export function requireUser(locals: App.Locals): NonNullable<App.Locals['user']> {
	return locals.user ?? error(401, 'Unauthorized');
}

/**
 * A detail route's 404: `notFound()` throws it; `requireId(id)` throws it for a malformed id, before any
 * query; `find(id, load)` is `load()`'s row for a well-formed id, else the 404.
 */
export type Guards = ReturnType<typeof notFoundHelpers>;

export function notFoundHelpers(message: string) {
	const notFound = (): never => error(404, message);
	const requireId = (id: string) => {
		if (!isUuid(id)) notFound();
	};
	const find = async <T>(id: string, load: () => Promise<T | null | undefined>): Promise<T> => {
		requireId(id);
		return (await load()) ?? notFound();
	};
	return { notFound, requireId, find };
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
