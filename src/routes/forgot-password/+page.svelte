<script lang="ts">
	import { resolve } from '$app/paths';
	import AuthForm from '#lib/components/AuthForm.svelte';
	import AuthPage from '#lib/components/AuthPage.svelte';
	import CheckEmail from '#lib/components/CheckEmail.svelte';
	import Field from '#lib/components/base/Field.svelte';
	import Group from '#lib/components/base/Group.svelte';
	import { es } from '#lib/copy/es.ts';
	import type { ActionData } from './$types';

	let { form }: { form: ActionData } = $props();

	// Never read the email from the URL: it would land in access logs and history.
	const initialEmail = $derived(form?.values?.email ?? '');
</script>

<svelte:head>
	<title>{es.auth.titles.forgot}</title>
</svelte:head>

{#if form?.checkEmail}
	<CheckEmail email={form.checkEmail} kind="reset" backHref={resolve('forgot-password')} />
{:else}
	<AuthPage
		back={resolve('login')}
		icon="key"
		title={es.auth.forgot.title}
		description={es.auth.forgot.body}
	>
		<AuthForm action="?/request" submitLabel={es.auth.forgot.submit}>
			<Group outlineErrors>
				<li data-invalid={!!form?.errors?.email || undefined}>
					<Field
						id="email"
						name="email"
						label={es.auth.fields.email}
						type="email"
						autocapitalize="none"
						required
						autocomplete="username"
						value={initialEmail}
						error={form?.errors?.email}
					/>
				</li>
			</Group>
		</AuthForm>
	</AuthPage>
{/if}
