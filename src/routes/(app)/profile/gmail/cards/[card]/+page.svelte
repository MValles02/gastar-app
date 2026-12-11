<script lang="ts">
	import Group from '#lib/components/base/Group.svelte';
	import { resolve } from '$app/paths';
	import FieldError from '#lib/components/base/FieldError.svelte';
	import FormShell from '#lib/components/forms/FormShell.svelte';
	import AccountLinkPicker from '#lib/components/links/AccountLinkPicker.svelte';
	import Header from '#lib/components/base/Header.svelte';
	import Segmented from '#lib/components/base/Segmented.svelte';
	import { es } from '#lib/copy/es.ts';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	const initial = $derived(form?.values ?? data.initial);
	// svelte-ignore state_referenced_locally
	let type = $state(initial.type);
	// svelte-ignore state_referenced_locally
	let arsId = $state(initial.arsAccountId);
	// svelte-ignore state_referenced_locally
	let usdId = $state(initial.usdAccountId);
	const errors = $derived(form?.errors ?? {});
	const cardTitle = $derived(es.imports.inbox.cardTitle(data.networkName, data.last4));
</script>

<svelte:head>
	<title>{es.ui.docTitle(es.profile.gmail.card.docTitle(data.networkName, data.last4))}</title>
</svelte:head>

<Header title={cardTitle} back={resolve('profile/gmail')} />

<div class="page">
	<FormShell action="?/save" {errors} cancel={false}>
		{#if data.creditOnly}
			<input type="hidden" name="type" value="credit" />
			<FieldError message={errors.type} />
		{:else}
			<div class="field">
				<span id="type-label" class="visually-hidden">{es.profile.gmail.card.type}</span>
				<Segmented
					name="type"
					options={[
						{ value: 'credit', label: es.profile.gmail.cardKind.credit },
						{ value: 'debit', label: es.profile.gmail.cardKind.debit }
					]}
					bind:value={type}
					labelledby="type-label"
				/>
				<FieldError message={errors.type} />
			</div>
		{/if}

		<Group outlineErrors>
			<AccountLinkPicker
				name="arsAccountId"
				currency="ARS"
				title={es.profile.gmail.card.arsTitle}
				items={data.arsAccounts}
				bind:value={arsId}
				error={errors.arsAccountId}
			/>
			<AccountLinkPicker
				name="usdAccountId"
				currency="USD"
				title={es.profile.gmail.card.usdTitle}
				items={data.usdAccounts}
				bind:value={usdId}
				error={errors.usdAccountId}
			/>
		</Group>
	</FormShell>
</div>

<style>
	.page {
		display: flex;
		flex-direction: column;
		gap: var(--space-4);
		padding-top: var(--space-1);
	}

	.field {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
	}
</style>
