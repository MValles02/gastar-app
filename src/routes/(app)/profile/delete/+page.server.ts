import { redirect } from '@sveltejs/kit';
import { es } from '#lib/copy/es.ts';
import { formFail } from '#lib/form.ts';
import { auth } from '#lib/server/auth.ts';
import {
	googleReauthAction,
	ignoreApiError,
	isApiError,
	reauthGate
} from '#lib/server/auth-forms.ts';
import { deleteUserAndData } from '#lib/server/delete-user.ts';
import { str } from '#lib/server/forms.ts';
import { deletionSummary } from '#lib/server/profile-queries.ts';
import { requireUser } from '#lib/server/guards.ts';
import { reauthMode } from '#lib/server/reauth.ts';
import type { Actions, PageServerLoad } from './$types';

/** What the confirmation lists: the user's real counts, so it says what is about to go. */
export const load: PageServerLoad = async ({ locals }) => {
	const user = requireUser(locals);
	return {
		summary: await deletionSummary(user.id),
		reauthMode: await reauthMode(user.id, locals.session),
		email: user.email
	};
};

export const actions: Actions = {
	delete: async ({ request, locals }) => {
		const userId = requireUser(locals).id;
		const gate = await reauthGate(userId, locals.session, {
			limit: 'deleteAccount',
			staleMessage: es.profile.errors.deleteStale
		});
		if ('failure' in gate) return gate.failure;

		if (gate.mode === 'password') {
			const password = str(await request.formData(), 'password');
			if (!password) return formFail(400, { formError: es.profile.errors.passwordRequired });

			try {
				await auth.api.verifyPassword({ body: { password }, headers: request.headers });
			} catch (err) {
				if (!isApiError(err)) throw err;
				gate.recordFailure();
				return formFail(400, { formError: es.profile.errors.passwordWrong });
			}
		}

		await deleteUserAndData(userId);
		// The sessions are gone with the user; signing out clears the browser's auth cookies.
		await ignoreApiError(() => auth.api.signOut({ headers: request.headers }));
		redirect(303, '/login');
	},

	google: googleReauthAction('/profile/delete')
};
