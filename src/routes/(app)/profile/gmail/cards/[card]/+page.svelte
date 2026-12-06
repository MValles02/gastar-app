<script lang="ts">
	import Group from '#lib/components/base/Group.svelte';
	import { resolve } from '$app/paths';
	import { openShallow } from '#lib/open-shallow.ts';
	import FormShell from '#lib/components/forms/FormShell.svelte';
	import OptionPicker from '#lib/components/pickers/OptionPicker.svelte';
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

<Header
	title={cardTitle}
	back={{ href: resolve('profile/gmail'), label: es.profile.gmail.card.back }}
/>

<div class="page">
	<FormShell action="?/save" {errors} cancel={false}>
		{#if data.creditOnly}
			<input type="hidden" name="type" value="credit" />
			{#if errors.type}<p class="error" role="alert">{errors.type}</p>{/if}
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
				{#if errors.type}<p class="error" role="alert">{errors.type}</p>{/if}
			</div>
		{/if}

		<Group>
			<li role="listitem">
				<OptionPicker
					name="arsAccountId"
					icon="cash"
					legend={es.accounts.currency.ARS}
					title={es.profile.gmail.card.arsTitle}
					items={data.arsAccounts}
					bind:value={arsId}
					placeholder={es.profile.pick}
					error={errors.arsAccountId}
					errorId="ars-error"
				>
					{#snippet empty()}
						<p class="hint">
							{es.profile.needArs}
							<a
								href={resolve('accounts/new')}
								onclick={(e) => openShallow(e, resolve('accounts/new'), 'newAccount')}
							>
								{es.accounts.create}
							</a>
						</p>
					{/snippet}
				</OptionPicker>
			</li>
			<li role="listitem">
				<OptionPicker
					name="usdAccountId"
					icon="dollar"
					legend={es.accounts.currency.USD}
					title={es.profile.gmail.card.usdTitle}
					items={data.usdAccounts}
					bind:value={usdId}
					placeholder={es.profile.optional}
					error={errors.usdAccountId}
					errorId="usd-error"
				>
					{#snippet empty()}
						<p class="hint">
							{es.profile.noUsd}
							<a
								href={resolve('accounts/new')}
								onclick={(e) => openShallow(e, resolve('accounts/new'), 'newAccount')}
							>
								{es.accounts.create}
							</a>
						</p>
					{/snippet}
				</OptionPicker>
			</li>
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

	.hint,
	.error {
		margin: 0;
		padding-inline: var(--space-4);
		font-size: var(--font-size-sm);
	}

	.hint {
		color: var(--text-muted);
	}

	.error {
		color: var(--negative);
	}
</style>
