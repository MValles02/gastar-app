import { formFail } from '#lib/form.ts';
import { redirect } from '@sveltejs/kit';
import { es } from '#lib/copy/es.ts';
import { CURRENCY_NAME } from '#lib/money.ts';
import { str } from '#lib/server/forms.ts';
import { chooseGaliciaAccount } from '#lib/server/imports/cards.ts';
import { currencyAccountOptions } from '#lib/server/imports/connections.ts';
import { getGaliciaConnection } from '#lib/server/imports/galicia/connection.ts';
import { importStatement } from '#lib/server/imports/galicia/import.ts';
import { parseGaliciaStatement, StatementError } from '#lib/server/imports/galicia/statement.ts';
import { checkStatementFile, readStatementPdf } from '#lib/server/imports/galicia/upload.ts';
import { pgErrorCode } from '#lib/server/db/errors.ts';
import { isBlocked, record } from '#lib/server/rate-limit.ts';
import { requireUser } from '#lib/server/guards.ts';
import { importUploadHref } from '#lib/toast-flags.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	const userId = requireUser(locals).id;
	const [connection, options] = await Promise.all([
		getGaliciaConnection(userId),
		currencyAccountOptions(userId)
	]);
	return {
		arsAccountId: connection?.arsAccountId ?? null,
		usdAccountId: connection?.usdAccountId ?? null,
		...options
	};
};

export const actions: Actions = {
	/** Guardar of the pesos and dollar accounts (an empty one is left as it is); back to this page. */
	account: async ({ locals, request, url }) => {
		const userId = requireUser(locals).id;
		const fd = await request.formData();
		const errors: { arsAccountId?: string; usdAccountId?: string } = {};
		for (const [currency, field] of [
			['ARS', 'arsAccountId'],
			['USD', 'usdAccountId']
		] as const) {
			const accountId = str(fd, field);
			// Credit alerts that waited for the Banco Galicia accounts become items now.
			if (accountId && !(await chooseGaliciaAccount(userId, currency, accountId)))
				errors[field] = es.imports.accountIn(CURRENCY_NAME[currency]);
		}
		if (errors.arsAccountId || errors.usdAccountId) return formFail(400, { errors });
		redirect(303, url.pathname);
	},

	/** Parses the statement in memory (never stored), stores its items, then auto-approves. */
	upload: async ({ locals, request }) => {
		const userId = requireUser(locals).id;
		if (await isBlocked('statementUpload', userId)) {
			return formFail(429, { errors: { upload: es.profile.galicia.rateLimited } });
		}
		const file = (await request.formData()).get('statement');
		const fileError = checkStatementFile(file);
		if (fileError) return formFail(400, { errors: { upload: fileError } });
		// Counts uploads that pass the size checks, before parsing.
		await record('statementUpload', userId);

		const bytes = await readStatementPdf(file as File);
		if (!bytes)
			return formFail(400, { errors: { upload: es.profile.galicia.statement.unreadable } });
		let result;
		try {
			result = await importStatement(userId, await parseGaliciaStatement(bytes));
		} catch (e) {
			if (e instanceof StatementError)
				return formFail(400, { errors: { upload: es.profile.galicia.statement[e.code] } });
			// Never log the statement itself: only that it failed and the DB code, if any.
			console.error('[galicia] statement import failed', pgErrorCode(e) ?? 'unknown');
			return formFail(500, { errors: { upload: es.profile.galicia.importFailed } });
		}
		if (!result.ok) {
			return formFail(400, {
				errors: { upload: es.profile.galicia.missingAccount[result.missing] }
			});
		}
		redirect(303, importUploadHref(result.created, result.autoApproved));
	}
};
