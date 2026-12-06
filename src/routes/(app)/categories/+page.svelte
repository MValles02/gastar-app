<script lang="ts">
	import Group from '#lib/components/base/Group.svelte';
	import Row from '#lib/components/base/Row.svelte';
	import SectionLabel from '#lib/components/base/SectionLabel.svelte';
	import { resolve } from '$app/paths';
	import Button from '#lib/components/base/Button.svelte';
	import CircleButton from '#lib/components/base/CircleButton.svelte';
	import { es } from '#lib/copy/es.ts';
	import EmptyState from '#lib/components/base/EmptyState.svelte';
	import FilterBar from '#lib/components/FilterBar.svelte';
	import ListFilterDrawer from '#lib/components/ListFilterDrawer.svelte';
	import { openShallow } from '#lib/open-shallow.ts';
	import Amount from '#lib/components/base/Amount.svelte';
	import Header from '#lib/components/base/Header.svelte';
	import {
		CURRENCIES,
		CURRENCY_OPTIONS,
		DEFAULT_CURRENCY,
		type Currency,
		signTone
	} from '#lib/money.ts';
	import { KIND_OPTIONS } from '#lib/movement.ts';
	import { activeListFilters } from '#lib/list-filter.ts';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	let open = $state(false);

	/** Currencies a row shows: the selected one, or (Ambas) each one with movements; none falls back to ARS. */
	const shown = (totals: Partial<Record<Currency, number>>): Currency[] => {
		if (data.filters.currency !== 'both') return [data.filters.currency];
		const present = CURRENCIES.filter((c) => totals[c] !== undefined);
		return present.length > 0 ? present : [DEFAULT_CURRENCY];
	};
	const kindOptions = [{ value: '', label: es.categories.all }, ...KIND_OPTIONS];
</script>

{#snippet add()}
	<CircleButton
		icon="plus"
		label={es.categories.new}
		href={resolve('categories/new')}
		onclick={(e) => openShallow(e, resolve('categories/new'), 'newCategory')}
	/>
{/snippet}

<svelte:head>
	<title>{es.ui.docTitle(es.categories.title)}</title>
</svelte:head>

<Header
	title={es.categories.title}
	back={{ previous: true }}
	action={data.hasAnyCategory ? add : undefined}
/>

<div class="page">
	{#if !data.hasAnyCategory}
		<EmptyState icon="categories" text={es.categories.empty}>
			{#snippet action()}
				<Button
					href={resolve('categories/new')}
					onclick={(e) => openShallow(e, resolve('categories/new'), 'newCategory')}
				>
					{es.categories.create}
				</Button>
			{/snippet}
		</EmptyState>
	{:else}
		<FilterBar
			q={data.filters.q}
			label={es.categories.search}
			active={activeListFilters(data.filters, DEFAULT_CURRENCY)}
			onfilters={() => (open = true)}
		/>

		{#if data.groups.length === 0}
			<EmptyState icon="search" text={es.categories.noMatch} />
		{:else}
			{#each data.groups as g (g.key)}
				<section aria-labelledby="group-{g.key}">
					<SectionLabel id="group-{g.key}" text={g.label} />
					<Group>
						{#each g.categories as c (c.id)}
							{#snippet value()}
								<span class="totals">
									{#each shown(c.totals) as cur (cur)}
										<span class:zero={!c.totals[cur]}>
											<Amount
												cents={c.totals[cur] ?? 0}
												currency={cur}
												tone={g.key === 'income'
													? 'income'
													: g.key === 'outcome'
														? 'expense'
														: signTone(c.totals[cur] ?? 0)}
											/>
										</span>
									{/each}
								</span>
							{/snippet}
							<Row
								href={resolve(`categories/${c.id}`)}
								onclick={(e) => openShallow(e, resolve(`categories/${c.id}`), 'category')}
								glyph={{ category: { icon: c.icon, color: c.color } }}
								title={c.name}
								trailing={value}
								dimmed={!!c.archivedAt}
							/>
						{/each}
					</Group>
				</section>
			{/each}
		{/if}
	{/if}
</div>

<!-- Currency only changes which amounts a row shows, not which rows are listed. -->
<ListFilterDrawer
	bind:open
	path="/categories"
	filters={data.filters}
	facets={data.facets}
	currencyDefault="ARS"
	currencyOptions={[{ value: 'both', label: es.categories.bothCurrencies }, ...CURRENCY_OPTIONS]}
	currencyCounts={false}
	{kindOptions}
	noun={[es.categories.noun[0], es.categories.noun[1]]}
/>

<style>
	.page {
		display: flex;
		flex-direction: column;
		gap: var(--space-5);
	}

	/* Month totals stacked on the right (ARS on top). */
	.totals {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
	}

	.zero {
		color: var(--text-muted);
	}
</style>
