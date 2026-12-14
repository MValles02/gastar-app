<script lang="ts">
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import AuthForm from '#lib/components/AuthForm.svelte';
	import CheckEmail from '#lib/components/CheckEmail.svelte';
	import Field from '#lib/components/base/Field.svelte';
	import Group from '#lib/components/base/Group.svelte';
	import LinkExpired from '#lib/components/LinkExpired.svelte';
	import { es } from '#lib/copy/es.ts';
	import { readPendingEmail, rememberPendingEmail } from '#lib/pending-email.ts';
	import type { ActionData } from './$types';

	let { form }: { form: ActionData } = $props();

	// A rejected resend (no JS) comes back with the typed address.
	let email = $derived(form?.values?.email ?? '');

	// The address we sent the link to, when this browser knows it: asking for a new one is one tap.
	onMount(() => {
		if (!email) email = readPendingEmail();
	});
</script>

<svelte:head>
	<title>{es.auth.titles.expired}</title>
</svelte:head>

{#if form?.checkEmail}
	<CheckEmail
		email={form.checkEmail}
		kind="verify"
		backHref={resolve('login')}
		onshown={() => rememberPendingEmail(form.checkEmail)}
	/>
{:else}
	<LinkExpired description={es.auth.expired.verify}>
		<AuthForm action="?/resend" submitLabel={es.auth.expired.again}>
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
						bind:value={email}
						error={form?.errors?.email}
					/>
				</li>
			</Group>
		</AuthForm>
	</LinkExpired>
{/if}
