import { auth } from '#lib/server/auth.ts';
import { emailFail, ignoreApiError, readEmail } from '#lib/server/auth-forms.ts';
import { isBlocked, record } from '#lib/server/rate-limit.ts';
import type { Actions, RequestEvent } from './$types';

// Always reports success (same state for unknown email, rate limit or failed send) so it
// cannot be used to probe which emails exist. Every attempt is recorded.
async function requestReset({ request, getClientAddress }: RequestEvent) {
	const ip = getClientAddress();
	const { email, error } = readEmail(await request.formData());
	if (error) return emailFail(email, error);

	const key = email.toLowerCase();
	// Rate limit policy (d): check both buckets, then record both even when blocked.
	const blocked =
		(await isBlocked('resetRequestIp', ip)) || (await isBlocked('resetRequestEmail', key));
	await record('resetRequestIp', ip);
	await record('resetRequestEmail', key);
	if (!blocked) {
		await ignoreApiError(() =>
			auth.api.requestPasswordReset({ body: { email, redirectTo: '/reset-password' } })
		);
	}
	return { checkEmail: email };
}

export const actions: Actions = { request: requestReset, resend: requestReset };
