import { localDay } from '#lib/dates.ts';
import { formFail } from '#lib/form.ts';
import { error, redirect } from '@sveltejs/kit';
import { automaticEnabled, changeImportFrom, sourceStatus } from '#lib/server/imports/automatic.ts';
import { str } from '#lib/server/forms.ts';
import { getGaliciaConnection } from '#lib/server/imports/galicia/connection.ts';
import { importsPending } from '#lib/server/imports/connections.ts';
import { earliestImportDay, getImportFromDay } from '#lib/server/imports/settings.ts';
import { requireUser } from '#lib/server/guards.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	const userId = requireUser(locals).id;
	const [{ mp, gmail }, galicia, pending] = await Promise.all([
		sourceStatus(userId),
		getGaliciaConnection(userId),
		importsPending(userId)
	]);
	const base = {
		// Mercado Pago and Gmail only where their OAuth clients are configured; Banco Galicia is always available.
		mp: mp ? (mp.state ?? 'unlinked') : null,
		gmail: gmail ? gmail.state : undefined,
		galiciaReady: !!galicia?.arsAccountId,
		// Pendientes, once a source is set up: the items to review (null before).
		pending
	};
	if (!mp && !gmail) return { ...base, importFrom: null, today: '', earliest: '', running: false };
	return {
		...base,
		// One minimum date for every automatic connection (Mercado Pago and Gmail alerts).
		importFrom: await getImportFromDay(userId),
		today: localDay(new Date()),
		earliest: earliestImportDay(),
		running: !!mp?.running || !!gmail?.running
	};
};

export const actions: Actions = {
	/** Guardar of "Importar desde", the minimum date of every automatic import; back to this page. */
	importFrom: async ({ locals, request, url }) => {
		if (!automaticEnabled()) error(404);
		const userId = requireUser(locals).id;
		const ymd = str(await request.formData(), 'from');
		const result = await changeImportFrom(userId, ymd);
		if ('error' in result) return formFail(result.status, { errors: { from: result.error } });
		redirect(303, url.pathname);
	}
};
