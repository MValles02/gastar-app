<script lang="ts">
	import { resolve } from '$app/paths';
	import { ACCOUNT_ICONS, toIconKey, toneOf, toSwatchKey } from '#lib/appearance.ts';
	import { autosaveChanged } from '#lib/autosave.ts';
	import { NAME_MAX_LENGTH } from '#lib/constants.ts';
	import { balanceTone, formatAmountInput } from '#lib/money.ts';
	import DetailLifecycle from '#lib/components/DetailLifecycle.svelte';
	import IconColorDrawer from '#lib/components/IconColorDrawer.svelte';
	import InlineText from '#lib/components/InlineText.svelte';
	import Amount from '#lib/components/base/Amount.svelte';
	import Glyph from '#lib/components/base/Glyph.svelte';
	import Group from '#lib/components/base/Group.svelte';
	import Row from '#lib/components/base/Row.svelte';
	import { es } from '#lib/copy/es.ts';
	import Status from '#lib/components/base/Status.svelte';
	import type { PageData } from './$types';

	type Detail = Pick<PageData, 'account' | 'balance'>;

	/**
	 * An account's detail and edit in one: tapping a row changes it and every change saves on its own
	 * (`?/update`) with a Deshacer toast. Archivar / Desarchivar and Eliminar (with confirm) sit below.
	 * Lives over the accounts list as a drawer (shallow route) or as the full /accounts/<id> page (the
	 * enclosing FormScreen).
	 */
	let {
		detail,
		actions,
		onsaved
	}: {
		detail: Detail;
		actions: PageData['actions'];
		/** A save's (or undo's) stored account. */
		onsaved: (next: Detail) => void;
	} = $props();

	const a = $derived(detail.account);
	const path = $derived(resolve(`accounts/${a.id}`));

	// What the update action stores, as the strings it takes.
	const values = $derived<Record<string, string>>({
		name: a.name,
		icon: toIconKey(a.icon),
		color: toSwatchKey(a.color) ?? 'green',
		initialBalance: formatAmountInput(a.initialBalance, a.currency)
	});

	const save = (fields: Record<string, string>) =>
		autosaveChanged<Detail>(`${path}?/update`, values, fields, onsaved);
	let iconOpen = $state(false);
	let iconError = $state('');
</script>

<div class="detail">
	<div class="hero">
		<Glyph icon={toIconKey(a.icon)} tone={toneOf(a.color)} size="hero" />
		<p class="name">{a.name}</p>
		<Amount
			size="hero"
			as="p"
			cents={detail.balance}
			currency={a.currency}
			tone={balanceTone(detail.balance)}
		/>
		{#if a.archived}<Status tone="neutral" label={es.accounts.archived} />{/if}
	</div>

	<Group>
		<Row title={es.ui.name} glyph={{ icon: 'pencil', tone: 'neutral' }}>
			{#snippet trailing()}
				<InlineText
					label={es.ui.name}
					value={values.name}
					maxlength={NAME_MAX_LENGTH}
					required
					onsave={(name) => save({ name })}
				>
					{#snippet display()}{a.name}{/snippet}
				</InlineText>
			{/snippet}
		</Row>
		<Row
			title={es.ui.iconColor.title}
			glyph={{ icon: 'palette', tone: 'neutral' }}
			onclick={() => (iconOpen = true)}
			haspopup
			error={iconError}
		>
			{#snippet trailing()}<Glyph
					icon={toIconKey(a.icon)}
					tone={toneOf(a.color)}
					size="chip"
				/>{/snippet}
		</Row>
		<Row title={es.accounts.initialBalance} glyph={{ icon: 'coins', tone: 'neutral' }}>
			{#snippet trailing()}
				<InlineText
					label={es.accounts.initialBalance}
					inputmode="decimal"
					amount
					value={values.initialBalance}
					onsave={(initialBalance) => save({ initialBalance })}
				>
					{#snippet display()}
						<Amount cents={a.initialBalance} currency={a.currency} />
					{/snippet}
				</InlineText>
			{/snippet}
		</Row>
		<Row readonly title={es.ui.currency} glyph={{ icon: 'dollar', tone: 'neutral' }}>
			{#snippet trailing()}{es.accounts.currency[a.currency]}{/snippet}
		</Row>
	</Group>

	<IconColorDrawer
		bind:open={iconOpen}
		icons={ACCOUNT_ICONS}
		icon={toIconKey(a.icon)}
		color={toSwatchKey(a.color) ?? 'green'}
		onpick={async (pick) => (iconError = (await save(pick)) ?? '')}
	/>

	<DetailLifecycle
		{path}
		sheet="account"
		can={actions}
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

	.name {
		margin: 0;
		color: var(--text-muted);
	}
</style>
