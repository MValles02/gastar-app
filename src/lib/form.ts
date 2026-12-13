import { fail } from '@sveltejs/kit';

/** Messages keyed by field; `form` holds one that belongs to the whole form. */
export type FormErrors = Partial<Record<string, string>>;

/**
 * The one way a form action fails: the posted `values` to refill the form and the `errors`. `errors`
 * has one type everywhere, so every failure of a route reads the same keys in its page.
 */
export const formFail = <V extends object = Record<string, string>>(
	status: number,
	data: { values?: V; errors: FormErrors; reauth?: true }
) => fail(status, data);

/** The form-level message of an enhanced submit's failed `result.data`. */
export const formError = (data: unknown) =>
	(data as { errors?: FormErrors } | undefined)?.errors?.form;
