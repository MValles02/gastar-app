<script lang="ts">
	import { refreshAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { toIconKey, toneOf } from '#lib/appearance.ts';
	import { balanceTone } from '#lib/money.ts';
	import { es } from '#lib/copy/es.ts';
	import AccountForm from '#lib/components/accounts/AccountForm.svelte';
	import DetailLifecycle from '#lib/components/DetailLifecycle.svelte';
	import FormScreen from '#lib/components/forms/FormScreen.svelte';
	import { closeAfterSave } from '#lib/components/forms/form-enhance.ts';
	import Amount from '#lib/components/base/Amount.svelte';
	import Glyph from '#lib/components/base/Glyph.svelte';
	import Group from '#lib/components/base/Group.svelte';
	import Row from '#lib/components/base/Row.svelte';
	import Status from '#lib/components/base/Status.svelte';
	import { openShallow } from '#lib/open-shallow.ts';
	import AdjustBalance from './AdjustBalance.svelte';
	import CardPending from './CardPending.svelte';
	import type { PageData } from './$types';

	/**
	 * An account's drawer: its balance, the card purchases not debited yet, the account form (Guardar posts `?/update`), Ajustar saldo (a
	 * drawer over this one; not on an archived account), then Movimientos, Archivar / Desarchivar and Eliminar.
	 */
	let { data, onclose }: { data: PageData; onclose: () => void } = $props();

	const a = $derived(data.account);
	const path = $derived(resolve(`accounts/${a.id}`));

	let adjusting = $state(false);
	/** The list behind, then this drawer's own data (the shallow route keeps the load it opened with). */
	async function reload() {
		await refreshAll();
		await openShallow(null, path, 'account', { replace: true });
	}
</script>

<FormScreen title={a.name} {onclose} onsaved={closeAfterSave(onclose)}>
	<div class="flex flex-col gap-6">
		<div class="flex flex-col items-center gap-2 text-center">
			<Glyph icon={toIconKey(a.icon)} tone={toneOf(a.color)} size="hero" />
			<Amount
				size="hero"
				as="p"
				cents={data.balance}
				currency={a.currency}
				tone={balanceTone(data.balance)}
			/>
			{#if a.archived}<Status tone="neutral" label={es.accounts.archived} />{/if}
		</div>

		{#if data.cardPending}
			<CardPending
				{path}
				pending={data.cardPending}
				balance={data.balance}
				currency={a.currency}
				{reload}
			/>
		{/if}

		<AccountForm initial={data.values} action="{path}?/update" edit />

		{#if !a.archived}
			<Group>
				<Row
					title={es.accounts.adjust.title}
					glyph={{ icon: 'coins', tone: 'neutral' }}
					haspopup
					onclick={() => (adjusting = true)}
				/>
			</Group>
		{/if}

		<DetailLifecycle
			{path}
			sheet="account"
			can={data.actions}
			messages={{
				archive: es.lifecycle.archive,
				archiveTitle: es.accounts.archiveTitle,
				archiveBody: es.lifecycle.archiveBody,
				unarchive: es.lifecycle.unarchive,
				deleteTitle: es.accounts.deleteTitle
			}}
			note={a.archived ? es.accounts.archivedNote : null}
			movementsHref={resolve(`movements?account=${a.id}&all=1`)}
		/>
	</div>

	<!-- Inside this drawer, so it stacks over it; outside the account's <form>. -->
	<FormScreen
		title={es.accounts.adjust.title}
		bind:open={adjusting}
		onclose={() => (adjusting = false)}
		drawerProps={{ initialFocus: 'input[name="amount"]' }}
	>
		<AdjustBalance
			action="{path}?/adjust"
			balance={data.balance}
			currency={a.currency}
			categories={data.categories}
			cardImports={data.cardImports}
			cardPending={data.cardPending?.amount ?? 0}
			{reload}
			onclose={() => (adjusting = false)}
		/>
	</FormScreen>
</FormScreen>
