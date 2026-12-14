<script lang="ts">
	import { resolve } from '$app/paths';
	import { USER_NAME_MAX_LENGTH } from '#lib/constants.ts';
	import { es } from '#lib/copy/es.ts';
	import AuthForm from '#lib/components/AuthForm.svelte';
	import AuthPage from '#lib/components/AuthPage.svelte';
	import AuthTabs from '#lib/components/AuthTabs.svelte';
	import CheckEmail from '#lib/components/CheckEmail.svelte';
	import { rememberPendingEmail } from '#lib/pending-email.ts';
	import TextField from '#lib/components/base/Field.svelte';
	import Group from '#lib/components/base/Group.svelte';
	import GoogleButton from '#lib/components/GoogleButton.svelte';
	import type { ActionData, PageData } from './$types';

	let { form, data }: { form: ActionData; data: PageData } = $props();

	let password = $state('');
</script>

<svelte:head>
	<title>{es.auth.titles.signup}</title>
</svelte:head>

{#if form?.checkEmail}
	<CheckEmail
		email={form.checkEmail}
		kind="verify"
		backHref={resolve('signup')}
		onshown={() => rememberPendingEmail(form.checkEmail)}
	/>
{:else}
	<AuthPage>
		<AuthTabs current="signup" />

		{#if !data.signupOpen}
			<p class="closed">{es.auth.signup.closed}</p>
		{:else}
			{#if data.googleEnabled}
				<GoogleButton />
			{/if}

			<AuthForm action="?/signup" submitLabel={es.auth.signup.submit} error={form?.errors?.form}>
				<Group outlineErrors>
					<li class:bad={!!form?.errors?.name}>
						<TextField
							id="name"
							name="name"
							label={es.auth.fields.name}
							autocomplete="name"
							maxlength={USER_NAME_MAX_LENGTH}
							required
							value={form?.values?.name ?? ''}
							error={form?.errors?.name}
						/>
					</li>
					<li class:bad={!!form?.errors?.email}>
						<TextField
							id="email"
							name="email"
							label={es.auth.fields.email}
							type="email"
							autocapitalize="none"
							required
							autocomplete="email"
							value={form?.values?.email ?? ''}
							error={form?.errors?.email}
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
							autocomplete="new-password"
							error={form?.errors?.password}
							hint={es.common.fields.passwordMin}
						/>
					</li>
				</Group>
			</AuthForm>
		{/if}
	</AuthPage>
{/if}

<style>
	.closed {
		margin: 0;
		color: var(--color-muted-foreground);
		text-align: center;
	}
</style>
