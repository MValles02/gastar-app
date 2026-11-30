/** Not-yet-migrated files per rule. Each phase removes its files; the last phase deletes this file. */
export default {
	'gastar/no-arbitrary-tailwind': [
		'src/lib/components/AuthTabs.svelte',
		'src/lib/components/pickers/DayOfMonthPicker.svelte'
	],
	'gastar/no-raw-color': ['src/lib/server/auth-emails.ts', 'src/lib/theme.ts'],
	'svelte/no-inline-styles': ['src/routes/(app)/reports/+page.svelte'],
	'no-restricted-imports': [
		'src/routes/(app)/+error.svelte',
		'src/routes/(app)/plan/setup/+page.svelte',
		'src/routes/+layout.svelte',
		'src/routes/login/+page.svelte',
		'src/routes/reset-password/+page.svelte',
		'src/routes/signup/+page.svelte',
		'src/routes/verify-email/+page.svelte'
	],
	'gastar/no-literal-text': [
		'src/lib/components/AuthPage.svelte',
		'src/lib/components/AuthTabs.svelte',
		'src/lib/components/CheckEmail.svelte',
		'src/lib/components/GoogleButton.svelte',
		'src/lib/components/NavProgress.svelte',
		'src/lib/components/Wordmark.svelte',
		'src/lib/components/categories/CategoryForm.svelte',
		'src/lib/components/pickers/DateRangePicker.svelte',
		'src/lib/components/pickers/DayOfMonthPicker.svelte',
		'src/lib/components/ui/calendar/calendar.svelte',
		'src/lib/components/ui/range-calendar/range-calendar.svelte',
		'src/routes/(app)/+error.svelte',
		'src/routes/(app)/+layout.svelte',
		'src/routes/(app)/plan/SavingsOptions.svelte',
		'src/routes/(app)/plan/setup/+page.svelte',
		'src/routes/forgot-password/+page.svelte',
		'src/routes/login/+page.svelte',
		'src/routes/reset-password/+page.svelte',
		'src/routes/signup/+page.svelte',
		'src/routes/verify-email/+page.svelte'
	]
};
