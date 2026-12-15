import { formFail } from '#lib/form.ts';
import { redirect } from '@sveltejs/kit';
import { es } from '#lib/copy/es.ts';
import { auth, googleEnabled } from '#lib/server/auth.ts';
import {
	EMAIL_NOT_VERIFIED,
	googleAction,
	isApiError,
	resendAction,
	VERIFY_EMAIL_PATH
} from '#lib/server/auth-forms.ts';
import { str } from '#lib/server/forms.ts';
import { isBlocked, record } from '#lib/server/rate-limit.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({ googleEnabled });

export const actions: Actions = {
	login: async ({ request, getClientAddress }) => {
		const ip = getClientAddress();
		const data = await request.formData();
		const email = str(data, 'email');
		const password = str(data, 'password');

		// Rate limit policy (b): count only failures.
		if (await isBlocked('signIn', ip)) {
			return formFail(429, {
				values: { email },
				errors: { form: es.common.tooManyAttempts('minuto') }
			});
		}

		if (!email || !password)
			return formFail(400, {
				values: { email },
				errors: { password: es.auth.login.badCredentials }
			});

		try {
			await auth.api.signInEmail({
				body: { email, password, callbackURL: VERIFY_EMAIL_PATH },
				headers: request.headers
			});
		} catch (err) {
			// Correct password, unverified email: Better Auth already re-sent the link.
			if (isApiError(err, EMAIL_NOT_VERIFIED)) return { checkEmail: email };
			if (!isApiError(err)) throw err;
			await record('signIn', ip);
			return formFail(400, {
				values: { email },
				errors: { password: es.auth.login.badCredentials }
			});
		}

		redirect(303, '/');
	},

	google: googleAction,

	resend: resendAction
};
