const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

/** Options shared by the long-lived preference cookies (currency, theme, last account). */
export const PREFERENCE_COOKIE_OPTIONS = {
	path: '/',
	maxAge: ONE_YEAR_SECONDS,
	sameSite: 'lax',
	httpOnly: true
	// `secure` is SvelteKit's default: on, except on http://localhost (WebKit drops Secure cookies there).
} as const;

export const THEME_COOKIE = 'theme';
