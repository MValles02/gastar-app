import { formFail } from '#lib/form.ts';
import { type RequestEvent } from '@sveltejs/kit';
import { es } from '#lib/copy/es.ts';
import { isUuid } from '../db/util';
import { str } from '../forms';
import { requireUser } from '../guards';
import { undoApproval } from './store';

/** The posted item `id`, or null when it is not a uuid. */
export async function postedItemId(request: Request) {
	const id = str(await request.formData(), 'id');
	return isUuid(id) ? id : null;
}

/**
 * Deshacer of a quick or automatic approval (inbox and /imports/auto): removes its movement and puts the
 * item back to pending; an undone automatic approval is never auto-approved again.
 */
export async function undoApprovalAction({ locals, request }: RequestEvent) {
	const userId = requireUser(locals).id;
	const id = await postedItemId(request);
	if (!id) return formFail(400, { errors: { form: es.imports.errors.undoFailed } });
	const result = await undoApproval(userId, id);
	if (result === 'changed') {
		return formFail(409, { errors: { form: es.imports.errors.undoChanged } });
	}
	if (result === 'stale') return formFail(409, { errors: { form: es.imports.errors.undoFailed } });
	return { undoneId: id };
}
