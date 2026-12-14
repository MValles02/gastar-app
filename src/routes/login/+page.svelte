<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import AuthForm from '#lib/components/AuthForm.svelte';
	import AuthPage from '#lib/components/AuthPage.svelte';
	import AuthTabs from '#lib/components/AuthTabs.svelte';
	import CheckEmail from '#lib/components/CheckEmail.svelte';
	import { rememberPendingEmail } from '#lib/pending-email.ts';
	import TextField from '#lib/components/base/Field.svelte';
	import Group from '#lib/components/base/Group.svelte';
	import { es } from '#lib/copy/es.ts';
	import GoogleButton from '#lib/components/GoogleButton.svelte';
	import Status from '#lib/components/base/Status.svelte';
	import { appear } from '#lib/motion.ts';
	import type { ActionData, PageData } from './$types';

	let { form, data }: { form: ActionData; data: PageData } = $props();

	let password = $state('');

	const reset = $derived(page.url.searchParams.get('reset') === '1');

	// Better Auth's `?error=<code>` after a Google sign-in; the raw code is never shown.
	const googleError = $derived.by(() => {
		const code = page.url.searchParams.get('error');
		if (!code) return undefined;
		if (code === 'account_not_linked') return es.auth.google.notLinked;
		if (code === 'access_denied') return es.auth.google.denied;
		if (code === 'signup_disabled') return es.auth.signup.closed;
		return es.auth.google.failed;
	});
</script>

<svelte:head>
	<title>{es.auth.titles.login}</title>
</svelte:head>

{#if form?.checkEmail}
	<CheckEmail
		email={form.checkEmail}
		kind="verify"
		backHref={resolve('login')}
		onshown={() => rememberPendingEmail(form.checkEmail)}
	/>
{:else}
	<AuthPage>
		<AuthTabs current="login" />

		{#if reset && !form}
			<p class="note" role="status" in:appear>
				<Status tone="ok" label={es.auth.login.resetDone} />
			</p>
		{/if}

		{#if data.googleEnabled}
			<GoogleButton />
		{/if}

		<AuthForm
			action="?/login"
			submitLabel={es.auth.login.submit}
			error={form?.errors?.form ?? (!form ? googleError : undefined)}
			onupdated={() => (password = '')}
		>
			<Group outlineErrors>
				<li>
					<TextField
						id="email"
						name="email"
						label={es.auth.fields.email}
						type="email"
						autocapitalize="none"
						required
						autocomplete="username"
						value={form?.values?.email ?? ''}
						describedby={form?.errors?.password ? 'password-error' : undefined}
					/>
				</li>
				<li class:bad={!!form?.errors?.password}>
					<TextField
						id="password"
						name="password"
						label={es.auth.fields.password}
						type="password"
						required
						bind:value={password}
						autocomplete="current-password"
						error={form?.errors?.password}
					/>
				</li>
			</Group>

			<a class="forgot" href={resolve('forgot-password')}>{es.auth.login.forgot}</a>
		</AuthForm>
	</AuthPage>
{/if}

<style>
	.note {
		margin: 0;
	}

	.forgot {
		align-self: flex-start;
		display: inline-flex;
		align-items: center;
		min-height: var(--spacing-control);
		margin-block: calc(-1 * var(--space-3)) calc(-1 * var(--space-2));
		font-size: var(--text-sm);
		font-weight: 500;
		color: var(--color-link);
		text-decoration: none;
	}
</style>
