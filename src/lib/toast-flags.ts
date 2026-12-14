/**
 * One-shot URL flags: a save leaves them on the screen it lands on, the screen reads them once
 * (toast, highlight, drawer) and `stripFlags` drops them. Written and read only here.
 */

/** Read-only search params (`page.url`'s are read-only). */
type Flags = Pick<URLSearchParams, 'get'>;

/**
 * Loose id check for a flag the client acts on: 36 hex digits and dashes. The server's strict
 * check is `isUuid` (`#lib/server/db/util.ts`); the two are kept apart on purpose.
 */
const looksLikeUuid = (s: string) => /^[0-9a-f-]{36}$/.test(s);

/** Where the plan wizard's last step lands: the plan, with `?planSaved=1`. */
export const PLAN_SAVED_HREF = '/plan?planSaved=1';
export const isPlanSaved = (sp: Flags) => sp.get('planSaved') === '1';

/** An alert's `?limit=<categoryId>`: the limit drawer to open, when it looks like an id. */
export function limitFlag(sp: Flags) {
	const limit = sp.get('limit');
	return limit && looksLikeUuid(limit) ? limit : null;
}

/** The import review's outcome, as `/imports?done=` (the review drawer reads it to toast). */
export type ImportDone = 'approved' | 'rejected' | 'stale';
export const importDoneHref = (done: string) => `/imports?done=${done}`;
/** The outcome a review redirect carries (anything but rejected or stale reads as approved). */
export function importDoneOf(location: string): ImportDone {
	const done = new URL(location, 'http://x').searchParams.get('done');
	return done === 'rejected' || done === 'stale' ? done : 'approved';
}

/** Where "Aprobar sugeridos" lands: how many were approved and how many stayed pending. */
export const importBulkHref = (approved: number, skipped: number) =>
	`/imports?approved=${approved}&skipped=${skipped}`;
/** Where a statement upload (Banco Galicia) lands: new items and how many were auto-approved. */
export const importUploadHref = (created: number, auto: number) =>
	`/imports?imported=${created}&auto=${auto}`;
/** The inbox's one-shot flags, stripped once their toast has shown. */
export const IMPORT_FLAGS = ['approved', 'skipped', 'imported', 'auto'] as const;

const countParam = (v: string | null) => (v !== null && /^\d{1,9}$/.test(v) ? Number(v) : null);

/** The inbox's flags: a bulk approval or a statement upload; null when absent. */
export function readImportFlags(sp: Flags) {
	const approved = countParam(sp.get('approved'));
	const imported = countParam(sp.get('imported'));
	return {
		bulk: approved === null ? null : { approved, skipped: countParam(sp.get('skipped')) ?? 0 },
		upload: imported === null ? null : { created: imported, auto: countParam(sp.get('auto')) ?? 0 }
	};
}

/** The id a create action redirected to (`/<collection>/<id>`). */
export const createdId = (location: string) => location.split('/').pop()!;
