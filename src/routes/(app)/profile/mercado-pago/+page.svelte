<script lang="ts">
	import Group from '#lib/components/base/Group.svelte';
	import FormShell from '#lib/components/forms/FormShell.svelte';
	import { savedInPlace } from '#lib/components/forms/form-enhance.ts';
	import AccountLinkPicker from '#lib/components/links/AccountLinkPicker.svelte';
	import { es } from '#lib/copy/es.ts';
	import OAuthLinkPage from '../OAuthLinkPage.svelte';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	// svelte-ignore state_referenced_locally
	let accountId = $state(data.connection?.accountId ?? '');
	const error = $derived(form && 'errors' in form ? form.errors?.accountId : undefined);
</script>

<OAuthLinkPage
	source="mp"
	name={es.profile.sources.mp}
	{data}
	tagline={es.profile.mercadoPago.tagline}
	disconnectNote={es.profile.mercadoPago.disconnectNote}
>
	{#snippet linked()}
		<FormShell
			action="?/account"
			errors={{ accountId: error }}
			cancel={false}
			canSave={!!accountId && accountId !== (data.connection?.accountId ?? '')}
			onsaved={savedInPlace}
		>
			<Group outlineErrors>
				<AccountLinkPicker
					name="accountId"
					currency="ARS"
					legend={es.profile.mercadoPago.accountLegend}
					title={es.profile.mercadoPago.accountTitle}
					items={data.accounts}
					bind:value={accountId}
					{error}
				/>
			</Group>
		</FormShell>
	{/snippet}
</OAuthLinkPage>
