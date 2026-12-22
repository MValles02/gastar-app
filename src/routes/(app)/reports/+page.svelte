<script lang="ts">
	import Amount from '#lib/components/base/Amount.svelte';
	import Button from '#lib/components/base/Button.svelte';
	import CurrencyTabs from '#lib/components/CurrencyTabs.svelte';
	import EmptyState from '#lib/components/base/EmptyState.svelte';
	import Group from '#lib/components/base/Group.svelte';
	import Header from '#lib/components/base/Header.svelte';
	import MonthNav from '#lib/components/MonthNav.svelte';
	import Row from '#lib/components/base/Row.svelte';
	import SectionLabel from '#lib/components/base/SectionLabel.svelte';
	import StackedBar from '#lib/components/base/StackedBar.svelte';
	import Tile from '#lib/components/base/Tile.svelte';
	import { resolve } from '$app/paths';
	import { es } from '#lib/copy/es.ts';
	import { CURRENCY_NAME, formatMoney, signTone } from '#lib/money.ts';
	import { markReplace } from '#lib/nav-stack.svelte.ts';
	import { toneOf } from '#lib/appearance.ts';
	import MonthBar from './MonthBar.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const hasMovements = $derived(data.bars?.some((b) => b.income !== 0 || b.outcome !== 0) ?? false);
	// Desktop (lg): the totals across the top, the chart beside the categories below.
	const desktopGrid = $derived(hasMovements && 'lg:grid lg:grid-cols-2 lg:items-start');

	const money = (c: number) => formatMoney(c, data.currency);
	// Spending is negated so Amount shows it as an outcome (red); zero stays neutral.
	const neg = (c: number) => (c === 0 ? 0 : -c);

	const comparison = $derived.by(() => {
		if (!data.comparison) return undefined;
		const { diff, day, month } = data.comparison;
		const amount = money(diff);
		// Cents that a peso amount hides are not a difference.
		const sign = amount === money(0) ? 0 : Math.sign(diff);
		return es.reports.comparison(sign, amount, es.reports.previous(day, month));
	});
</script>

<svelte:head>
	<title>{es.ui.docTitle(es.reports.title)}</title>
</svelte:head>

<Header title={es.reports.title} />

<div class={['relative flex flex-col gap-6', desktopGrid]}>
	<div class="flex flex-wrap items-center justify-between gap-2 lg:col-span-full">
		<CurrencyTabs value={data.currency} />
		{#if data.hasCurrency}
			<MonthNav
				label={data.nav.label}
				prevHref={resolve(`reports?month=${data.nav.prev}`)}
				nextHref={data.nav.isCurrent ? null : resolve(`reports?month=${data.nav.next}`)}
			/>
		{/if}
	</div>

	{#if !data.hasCurrency}
		<EmptyState icon="accounts" text={es.reports.noAccounts(CURRENCY_NAME[data.currency])}>
			{#snippet action()}
				<Button href={resolve('accounts/new')}>
					{es.accounts.create}
				</Button>
			{/snippet}
		</EmptyState>
	{:else}
		{@const max = Math.max(1, ...data.bars.flatMap((b) => [b.income, b.outcome]))}
		{#if !hasMovements}
			<EmptyState icon="chart" text={es.reports.noMovements(CURRENCY_NAME[data.currency])} />
		{:else}
			<!-- Resultado spans the grid; Ingresos and Gastos sit side by side beneath it (all three in a row on desktop). -->
			<div
				class="grid grid-cols-2 gap-3 lg:col-span-full lg:grid-cols-3 [&>:first-child]:col-span-full lg:[&>:first-child]:col-span-1"
			>
				<Tile ariaLabel={es.reports.result} eyebrow={es.reports.result}>
					<Amount
						size="hero"
						as="p"
						cents={data.net}
						currency={data.currency}
						tone={signTone(data.net)}
					/>
				</Tile>
				<Tile ariaLabel={es.reports.income} eyebrow={es.reports.income}>
					<Amount size="tile" as="p" cents={data.income} currency={data.currency} tone="income" />
				</Tile>
				<Tile ariaLabel={es.reports.outcome} eyebrow={es.reports.outcome} caption={comparison}>
					<Amount
						size="tile"
						as="p"
						cents={neg(data.outcome)}
						currency={data.currency}
						tone="expense"
					/>
				</Tile>
			</div>

			<Tile ariaLabel={es.reports.last6} eyebrow={es.reports.last6}>
				<!-- Bleeds to the card edges so each month link stays at least 2.75rem wide at 320px. -->
				<ul class="-mx-4 grid list-none grid-cols-months p-0">
					{#each data.bars as b (b.ym)}
						{@const current = b.ym === data.nav.ym}
						<li>
							<a
								class="flex min-h-control flex-col items-center gap-2 rounded-lg pt-2 pb-1.5 text-muted-foreground no-underline active:bg-muted"
								href={resolve(`reports?month=${b.ym}`)}
								data-sveltekit-replacestate
								onclick={markReplace}
								aria-current={current ? 'true' : undefined}
								aria-label={es.reports.barLabel(b.label, money(b.income), money(b.outcome))}
							>
								<span
									class={[
										'flex h-30 items-end justify-center gap-1',
										current ? 'opacity-100' : 'opacity-38'
									]}
									aria-hidden="true"
								>
									{#if b.income > 0}<MonthBar
											kind="in"
											--h="{(b.income / max) * 100}%"
										/>{/if}{#if b.outcome > 0}<MonthBar
											kind="out"
											--h="{(b.outcome / max) * 100}%"
										/>{/if}
								</span>
								<span
									class={[
										'text-center font-size-xs',
										current ? 'font-semibold text-foreground' : 'font-medium'
									]}
									aria-hidden="true"
								>
									{b.label}
								</span>
							</a>
						</li>
					{/each}
				</ul>
			</Tile>

			<Group labelledby="cat-heading">
				{#snippet head()}
					<SectionLabel id="cat-heading" text={es.reports.byCategory} />
					{#if data.slices.length > 0}
						<StackedBar
							segments={data.slices.map((s) => ({ share: s.percent / 100, tone: toneOf(s.color) }))}
						/>
					{/if}
				{/snippet}
				{#if data.slices.length === 0}
					<li class="flex min-h-14 items-center px-4 font-size-sm text-muted-foreground">
						{es.reports.noExpenses}
					</li>
				{/if}
				{#each data.slices as s (s.id)}
					{#snippet sliceValue()}
						<!-- The share sits beside the amount, muted. -->
						<span class="mr-2 font-size-sm font-normal text-muted-foreground">{s.percent}%</span>
						<Amount cents={s.amount} currency={data.currency} tone="expense" />
					{/snippet}
					<Row
						href={resolve(`categories/${s.id}?month=${data.nav.ym}`)}
						glyph={{ category: { icon: s.icon ?? null, color: s.color } }}
						title={s.name}
						trailing={sliceValue}
					/>
				{/each}
			</Group>
		{/if}
	{/if}
</div>
