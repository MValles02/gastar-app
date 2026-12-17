import { formFail } from '#lib/form.ts';
import { es } from '#lib/copy/es.ts';
import { isValidPasswordLength, userNameError } from '#lib/fields.ts';
import { auth, googleEnabled, signupOpen } from '#lib/server/auth.ts';
import {
	googleAction,
	ignoreApiError,
	readEmail,
	resendAction,
	VERIFY_EMAIL_PATH
} from '#lib/server/auth-forms.ts';
import { str } from '#lib/server/forms.ts';
import { isBlocked, record } from '#lib/server/rate-limit.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({ googleEnabled, signupOpen });

export const actions: Actions = {
	signup: async ({ request, getClientAddress }) => {
		if (!signupOpen) return formFail(403, { errors: { form: es.auth.signup.closed } });
		const ip = getClientAddress();
		const data = await request.formData();
		const name = str(data, 'name').trim();
		const { email, error: emailError } = readEmail(data);
		const password = str(data, 'password');

		// Rate limit policy (c): count attempts that pass validation.
		if (await isBlocked('signUp', ip)) {
			return formFail(429, {
				values: { name, email },
				errors: { form: es.common.tooManyAttempts('rato') }
			});
		}

		const errors: { name?: string; email?: string; password?: string } = {};
		errors.name = userNameError(name);
		errors.email = emailError;
		if (!isValidPasswordLength(password)) errors.password = es.common.fields.passwordMin;
		if (errors.name || errors.email || errors.password) {
			return formFail(400, { values: { name, email }, errors });
		}

		await record('signUp', ip);
		// Anti-enumeration: an existing email (the owner gets an email instead) and a failed
		// send both end in the same state as success.
		await ignoreApiError(() =>
			auth.api.signUpEmail({
				body: { name, email, password, callbackURL: VERIFY_EMAIL_PATH },
				headers: request.headers
			})
		);
		return { checkEmail: email };
	},

	google: googleAction,

	resend: resendAction
};
