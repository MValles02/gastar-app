import { redirect } from '@sveltejs/kit';
import { es } from '#lib/copy/es.ts';
import { formFail } from '#lib/form.ts';
import { CURRENCY_NAME } from '#lib/money.ts';
import { accountOption } from '#lib/server/accounts/queries.ts';
import { str } from '#lib/server/forms.ts';
import { activeAccountsIn } from '#lib/server/imports/connections.ts';
import { MP_LINK, mpConnection } from '#lib/server/imports/mercado-pago/oauth.ts';
import { connectAction, disconnectAction, linkFlash } from '#lib/server/imports/oauth-link.ts';
import { MP_CURRENCY, setReceivingAccount } from '#lib/server/imports/mercado-pago/settings.ts';
import { requireUser } from '#lib/server/guards.ts';
import { linkActions, whenLinkEnabled } from '../link-guard.server.ts';
import type { Actions, PageServerLoad } from './$types';

export const load = whenLinkEnabled(MP_LINK, (async ({ locals, url }) => {
	const userId = requireUser(locals).id;
	return {
		connection: await mpConnection(userId),
		accounts: (await activeAccountsIn(userId, MP_CURRENCY)).map(accountOption),
		...linkFlash(MP_LINK, url)
	};
}) satisfies PageServerLoad);

export const actions = linkActions(MP_LINK, {
	connect: connectAction(MP_LINK),

	/** Guardar of the receiving account; back to this page. */
	account: async ({ locals, request, url }) => {
		const accountId = str(await request.formData(), 'accountId');
		if (!(await setReceivingAccount(requireUser(locals).id, accountId))) {
			return formFail(400, {
				errors: { accountId: es.imports.accountIn(CURRENCY_NAME[MP_CURRENCY]) }
			});
		}
		redirect(303, url.pathname);
	},

	disconnect: disconnectAction(MP_LINK)
} satisfies Actions);
