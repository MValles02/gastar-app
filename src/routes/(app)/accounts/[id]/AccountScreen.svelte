<script lang="ts">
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
	import Status from '#lib/components/base/Status.svelte';
	import type { PageData } from './$types';

	/**
	 * An account's drawer: its balance, the account form (Guardar posts `?/update`), then Movimientos,
	 * Archivar / Desarchivar and Eliminar.
	 */
	let { data, onclose }: { data: PageData; onclose: () => void } = $props();

	const a = $derived(data.account);
	const path = $derived(resolve(`accounts/${a.id}`));
</script>

<FormScreen title={a.name} {onclose} onsaved={closeAfterSave(onclose)}>
	<div class="detail">
		<div class="hero">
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

		<AccountForm initial={data.values} action="{path}?/update" edit />

		<DetailLifecycle
			{path}
			sheet="account"
			can={data.actions}
			messages={{
				archive: es.accounts.archive,
				archiveTitle: es.accounts.archiveTitle,
				archiveBody: es.accounts.archiveBody,
				unarchive: es.accounts.unarchive,
				deleteTitle: es.accounts.deleteTitle,
				deleteBody: es.accounts.deleteBody
			}}
			note={a.archived ? es.accounts.archivedNote : null}
			movementsHref={resolve(`movements?account=${a.id}&all=1`)}
		/>
	</div>
</FormScreen>

<style>
	.detail {
		display: flex;
		flex-direction: column;
		gap: var(--space-5);
	}

	.hero {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--space-2);
		text-align: center;
	}

	.hero > :global(.amount) {
		align-self: stretch;
	}
</style>
