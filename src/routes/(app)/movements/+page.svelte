<script lang="ts">
	import Group from '#lib/components/base/Group.svelte';
	import { resolve } from '$app/paths';
	import { navigating, page } from '$app/state';
	import { untrack } from 'svelte';
	import { SvelteURLSearchParams } from 'svelte/reactivity';
	import { fade, recordOffsets, slide } from '#lib/motion.ts';
	import Icon from '#lib/components/Icon.svelte';
	import Button from '#lib/components/base/Button.svelte';
	import { es } from '#lib/copy/es.ts';
	import { signTone } from '#lib/money.ts';
	import DateRangePicker from '#lib/components/pickers/DateRangePicker.svelte';
	import EmptyState from '#lib/components/base/EmptyState.svelte';
	import FilterBar from '#lib/components/FilterBar.svelte';
	import MovementFiltersDrawer from '#lib/components/movements/MovementFiltersDrawer.svelte';
	import Amount from '#lib/components/base/Amount.svelte';
	import MovementRow from '#lib/components/movements/MovementRow.svelte';
	import OptionPicker from '#lib/components/pickers/OptionPicker.svelte';
	import Header from '#lib/components/base/Header.svelte';
	import SectionLabel from '#lib/components/base/SectionLabel.svelte';
	import Segmented from '#lib/components/base/Segmented.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	// A literal: Svelte trims whitespace around inline text in blocks.
	const CURRENCY_SEP = ' · ';

	let filtersOpen = $state(false);

	let type = $derived<string>(data.filters.type);
	// The drawer edits several; the in-page controls show the first.
	let account = $derived<string>(data.accountIds[0] ?? '');
	let category = $derived<string>(data.categoryIds[0] ?? '');
	let from = $derived<string>(data.filters.from);
	let to = $derived<string>(data.filters.to);

	const typeOptions = (['', 'income', 'outcome', 'transfer'] as const).map((value) => ({
		value,
		label: es.movements.typeLabels[value || 'all']
	}));

	const filterParams = () => {
		// SvelteURLSearchParams: required by the svelte/prefer-svelte-reactivity lint rule.
		const sp = new SvelteURLSearchParams();
		for (const [k, v] of Object.entries(data.filters)) if (v) sp.set(k, v);
		if (data.allDates) sp.set('all', '1');
		for (const id of data.accountIds) sp.append('account', id);
		for (const id of data.categoryIds) sp.append('category', id);
		return sp;
	};
	const pageQuery = (page: number) => {
		const sp = filterParams();
		sp.set('page', String(page));
		return sp.toString();
	};
	const firstPageQuery = $derived(filterParams().toString());

	// A new filter or page (a tap) fades the list in. A search (typed) updates it in place with no
	// motion. A refresh of the same address (a delete, its undo, pull-to-refresh) slides the rows
	// that moved, from offsets recorded right before the update, and fades in the ones that return.
	const listKey = $derived(
		JSON.stringify([
			{ ...data.filters, q: '' },
			data.allDates,
			data.accountIds,
			data.categoryIds,
			data.page
		])
	);
	let groups = $state<HTMLElement>();
	let lastSearch: string | undefined;
	let inPlace = $state(false);
	$effect.pre(() => {
		void data.months;
		untrack(() => {
			inPlace = page.url.search === lastSearch;
			lastSearch = page.url.search;
			recordOffsets(inPlace ? groups : undefined);
		});
	});

	// The search term is not a filter: the badge and Limpiar count only the drawer filters.
	const filterCount = $derived(data.activeCount - (data.filters.q ? 1 : 0));
</script>

<svelte:head>
	<title>{es.ui.docTitle(es.movements.title)}</title>
</svelte:head>

<Header title={es.movements.title} />

{#snippet fields(submit: () => void)}
	<span id="type-label" class="sr-only">{es.ui.type}</span>
	<Segmented
		name="type"
		options={typeOptions}
		bind:value={type}
		labelledby="type-label"
		onchange={submit}
	/>
	<!-- Rows of one card, like the movement form. -->
	<div class="overflow-hidden rounded-card border border-card-edge bg-card">
		<OptionPicker
			name="account"
			legend={es.ui.account}
			title={es.ui.account}
			items={data.accounts}
			bind:value={account}
			placeholder={es.movements.all}
			empty={es.ui.noOptions}
		/>
		<OptionPicker
			name="category"
			legend={es.ui.category}
			title={es.ui.category}
			items={data.categories}
			bind:value={category}
			placeholder={es.movements.all}
			empty={es.ui.noOptions}
		/>
		<DateRangePicker bind:from bind:to />
	</div>
{/snippet}

<FilterBar
	q={data.filters.q}
	label={es.movements.search}
	placeholder={es.movements.search}
	active={filterCount}
	filters={fields}
	onfilters={() => (filtersOpen = true)}
/>

<div class="relative flex flex-col gap-6">
	<MovementFiltersDrawer
		bind:open={filtersOpen}
		filters={data.filters}
		accountIds={data.accountIds}
		categoryIds={data.categoryIds}
		accounts={data.accounts}
		categories={data.categories}
	/>

	{#key listKey}
		<!-- pt-group: the band above has no bottom spacing of its own. -->
		<div class="flex flex-col gap-6 pt-group" in:fade>
			{#if data.months.length === 0}
				{#if data.page > 1}
					<EmptyState icon="search" text={es.movements.empty.noMore}>
						{#snippet action()}
							<Button href={resolve(`movements?${firstPageQuery}`)} variant="outline">
								{es.movements.empty.firstPage}
							</Button>
						{/snippet}
					</EmptyState>
				{:else if data.activeCount === 0}
					<EmptyState icon="movements" text={es.movements.empty.none}>
						{#snippet action()}
							<Button href={resolve('movements/new')}>
								{es.ui.newMovement}
							</Button>
						{/snippet}
					</EmptyState>
				{:else}
					<EmptyState icon="search" text={es.movements.empty.noResults}>
						{#snippet action()}
							<Button href={resolve('movements')} variant="outline">
								{es.movements.clearFilters}
							</Button>
						{/snippet}
					</EmptyState>
				{/if}
			{:else}
				{#if data.summary}
					<p class="font-size-sm text-muted-foreground" role="status">
						{data.summary.count}
						{es.movements.count[data.summary.count === 1 ? 0 : 1]}
					</p>
				{/if}
				<!-- The groups and each day are offset parents for the row slide (motion.ts `slide`). -->
				<div
					class="relative flex flex-col gap-6 transition-opacity duration-(--dur-base) ease-out aria-busy:opacity-50"
					bind:this={groups}
					aria-busy={navigating.to !== null}
				>
					{#each data.months.flatMap((mo) => mo.days) as g (g.day)}
						<section
							class="relative"
							aria-labelledby="day-{g.day}"
							data-slide
							animate:slide
							in:fade={{ skip: !inPlace }}
						>
							<SectionLabel text={g.heading} id="day-{g.day}">
								{#snippet aside()}
									<!-- `day-total`: an e2e hook. -->
									<span class="day-total text-right font-size-xs font-semibold tracking-normal">
										<span class="sr-only">{es.movements.dayNet}: </span>
										{#each g.net as n, i (n.currency)}
											{#if i > 0}{CURRENCY_SEP}{/if}
											<Amount cents={n.cents} currency={n.currency} tone={signTone(n.cents)} />
										{/each}
									</span>
								{/snippet}
							</SectionLabel>
							<Group class="relative">
								{#each g.items as m (m.id)}
									<li role="listitem" data-slide animate:slide in:fade={{ skip: !inPlace }}>
										<MovementRow {m} item={false} />
									</li>
								{/each}
							</Group>
						</section>
					{/each}
				</div>

				{#if data.page > 1 || data.hasNext}
					<nav
						class="grid grid-cols-2 gap-3 [&>:only-child]:col-span-2"
						aria-label={es.movements.pagerLabel}
					>
						{#if data.page > 1}
							<Button href={resolve(`movements?${pageQuery(data.page - 1)}`)} variant="outline">
								<Icon name="chevron-left" size="sm" />{es.movements.pager.newer}
							</Button>
						{/if}
						{#if data.hasNext}
							<Button href={resolve(`movements?${pageQuery(data.page + 1)}`)} variant="outline">
								{es.movements.pager.older}<Icon name="chevron-right" size="sm" />
							</Button>
						{/if}
					</nav>
				{/if}
			{/if}
		</div>
	{/key}
</div>
