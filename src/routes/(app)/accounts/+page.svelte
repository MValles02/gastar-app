<script lang="ts">
	import Group from '#lib/components/base/Group.svelte';
	import Row from '#lib/components/base/Row.svelte';
	import SectionLabel from '#lib/components/base/SectionLabel.svelte';
	import { CURRENCY_OPTIONS, balanceTone } from '#lib/money.ts';
	import { resolve } from '$app/paths';
	import Button from '#lib/components/base/Button.svelte';
	import CircleButton from '#lib/components/base/CircleButton.svelte';
	import { es } from '#lib/copy/es.ts';
	import EmptyState from '#lib/components/base/EmptyState.svelte';
	import FilterBar from '#lib/components/FilterBar.svelte';
	import ListFilterDrawer from '#lib/components/ListFilterDrawer.svelte';
	import { activeListFilters } from '#lib/list-filter.ts';
	import { openShallow } from '#lib/open-shallow.ts';
	import Amount from '#lib/components/base/Amount.svelte';
	import Header from '#lib/components/base/Header.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	let open = $state(false);
</script>

{#snippet add()}
	<CircleButton
		icon="plus"
		label={es.accounts.new}
		href={resolve('accounts/new')}
		onclick={(e) => openShallow(e, resolve('accounts/new'), 'newAccount')}
	/>
{/snippet}

<svelte:head>
	<title>{es.ui.docTitle(es.accounts.title)}</title>
</svelte:head>

<Header
	title={es.accounts.title}
	back={resolve('profile')}
	action={data.hasAnyAccount ? add : undefined}
/>

<div class="page">
	{#if !data.hasAnyAccount}
		<EmptyState icon="accounts" text={es.accounts.empty}>
			{#snippet action()}
				<Button
					href={resolve('accounts/new')}
					onclick={(e) => openShallow(e, resolve('accounts/new'), 'newAccount')}
				>
					{es.accounts.create}
				</Button>
			{/snippet}
		</EmptyState>
	{:else}
		<FilterBar
			q={data.filters.q}
			label={es.accounts.search}
			placeholder={es.accounts.search}
			active={activeListFilters(data.filters, '')}
			onfilters={() => (open = true)}
		/>

		{#if data.groups.length === 0}
			<EmptyState icon="search" text={es.accounts.noMatch} />
		{:else}
			<!-- Balances are totalled per currency group, never across currencies. -->
			{#each data.groups as g (g.currency)}
				<section aria-labelledby="group-{g.currency}">
					<SectionLabel id="group-{g.currency}" text={g.label}>
						{#snippet aside()}
							<span class="group-total">
								<Amount cents={g.total} currency={g.currency} tone={balanceTone(g.total)} />
							</span>
						{/snippet}
					</SectionLabel>
					<Group>
						{#each g.accounts as a (a.id)}
							{#snippet value()}
								<Amount cents={a.balance} currency={a.currency} tone={balanceTone(a.balance)} />
							{/snippet}
							<Row
								href={resolve(`accounts/${a.id}`)}
								onclick={(e) => openShallow(e, resolve(`accounts/${a.id}`), 'account')}
								glyph={{ account: { icon: a.icon, color: a.color } }}
								title={a.name}
								trailing={value}
								status={a.archivedAt ? { tone: 'neutral', label: es.accounts.archived } : undefined}
								dimmed={!!a.archivedAt}
							/>
						{/each}
					</Group>
				</section>
			{/each}
		{/if}
	{/if}
</div>

<ListFilterDrawer
	bind:open
	path="/accounts"
	filters={data.filters}
	facets={data.facets}
	currencyDefault=""
	currencyOptions={[{ value: '', label: es.accounts.bothCurrencies }, ...CURRENCY_OPTIONS]}
	currencyCounts
	noun={[es.accounts.noun[0], es.accounts.noun[1]]}
/>

<style>
	.page {
		display: flex;
		flex-direction: column;
		gap: var(--space-5);
	}

	.group-total {
		font-family: var(--font-display);
		font-size: var(--font-size-sm);
		font-weight: 600;
		color: var(--text);
	}
</style>
