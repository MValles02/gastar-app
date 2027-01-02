<script lang="ts">
	import { resolve } from '$app/paths';
	import { toneOf } from '#lib/appearance.ts';
	import { es } from '#lib/copy/es.ts';
	import { cssVars } from '#lib/css-vars.ts';
	import { balanceTone, formatMoney, signTone } from '#lib/money.ts';
	import ActionLink from '#lib/components/ActionLink.svelte';
	import CurrencyTabs from '#lib/components/CurrencyTabs.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import PaceChart from '#lib/components/PaceChart.svelte';
	import Amount from '#lib/components/base/Amount.svelte';
	import Button from '#lib/components/base/Button.svelte';
	import EmptyState from '#lib/components/base/EmptyState.svelte';
	import Group from '#lib/components/base/Group.svelte';
	import Header from '#lib/components/base/Header.svelte';
	import Meter from '#lib/components/base/Meter.svelte';
	import Row from '#lib/components/base/Row.svelte';
	import SectionLabel from '#lib/components/base/SectionLabel.svelte';
	import StackedBar from '#lib/components/base/StackedBar.svelte';
	import Tile from '#lib/components/base/Tile.svelte';
	import MovementRow from '#lib/components/movements/MovementRow.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	// Desktop (lg): Disponible beside the tiles, then the spending beside the recent movements.
	const desktopGrid = $derived(data.hasCurrencyAccount && 'lg:grid lg:grid-cols-3 lg:items-start');
</script>

<svelte:head>
	<title>{es.home.docTitle}</title>
</svelte:head>

<Header title={es.home.greeting(data.header.firstName)} eyebrow={data.header.date} />

<div class={['flex flex-col gap-6', desktopGrid]}>
	{#if !data.hasAnyAccount}
		<div class="flex min-h-empty-fill items-center justify-center">
			<EmptyState icon="accounts" text={es.home.empty}>
				{#snippet action()}
					<Button href={resolve('accounts/new')}>
						{es.accounts.create}
					</Button>
				{/snippet}
			</EmptyState>
		</div>
	{:else}
		{#if data.pendingImports}
			<a
				class="inline-flex min-h-control items-center gap-2 self-start rounded-full border border-border bg-card px-4 font-size-sm font-medium text-foreground no-underline lg:col-span-full lg:justify-self-start"
				href={resolve('imports')}
			>
				<span class="size-2 rounded-full bg-link" aria-hidden="true"></span>
				<span>{es.home.pending(data.pendingImports)}</span>
				<Icon name="chevron-right" size="sm" />
			</a>
		{/if}

		<div class="flex items-center justify-between lg:col-span-full [&>:last-child]:ms-auto">
			{#if data.hasCurrencyAccount && data.plan?.summary}<SectionLabel
					id="available-heading"
					text={data.currency === 'ARS' ? es.home.available : es.home.availableInPesos}
				/>{/if}
			<CurrencyTabs value={data.currency} />
		</div>

		{#if !data.hasCurrencyAccount}
			<EmptyState icon="accounts" text={es.home.noCurrencyAccounts(data.currencyWord)} />
		{:else}
			{#if data.plan?.summary}
				<!-- Inicio's Disponible is bigger than other heroes. -->
				<section class="hero-lg lg:col-span-2 lg:row-span-2" aria-labelledby="available-heading">
					<Amount
						size="hero"
						as="p"
						cents={data.plan.summary.available}
						currency="ARS"
						tone={balanceTone(data.plan.summary.available)}
					/>
					{#if data.plan.pace}<PaceChart {...data.plan.pace} />{/if}
				</section>
			{:else}
				<Tile
					eyebrow={es.home.available}
					href={resolve('plan/setup')}
					indicator="chevron"
					class="lg:col-span-2 lg:row-span-2"
				>
					<p class="text-muted-foreground">{es.home.noPlan}</p>
				</Tile>
			{/if}

			<div class="grid grid-cols-2 gap-3 lg:grid-cols-1">
				<Tile eyebrow={es.home.balance} href={resolve('accounts')} indicator="arrow">
					<Amount
						size="value"
						as="p"
						cents={data.balance}
						currency={data.currency}
						tone={balanceTone(data.balance)}
					/>
				</Tile>
				<Tile eyebrow={es.home.result}>
					<Amount
						size="value"
						as="p"
						cents={data.monthNet}
						currency={data.currency}
						tone={signTone(data.monthNet)}
					/>
				</Tile>
			</div>

			{#if data.bills}
				{@const b = data.bills}
				{@const value = es.home.billsValue(
					formatMoney(b.paid, data.currency),
					formatMoney(b.total, data.currency)
				)}
				<Tile eyebrow={es.home.bills} href={resolve('plan')} indicator="chevron">
					{#snippet lead()}
						<Meter
							shape="ring"
							tone="primary"
							percent={b.total > 0 ? (b.paid / b.total) * 100 : 0}
						/>
					{/snippet}
					<!-- Shrinks to one line down to the secondary size, then wraps. -->
					<p
						class="@container font-display font-size-value font-medium"
						{@attach cssVars({
							'--chars': String(value.length),
							'--fit-min': 'var(--text-sm)'
						})}
					>
						<span class="fit-value">{value}</span>
					</p>
				</Tile>
			{/if}

			{#if data.topCategories.length > 0}
				<Group labelledby="spending-heading">
					{#snippet head()}
						<SectionLabel id="spending-heading" text={es.home.spending(data.monthName)}>
							{#snippet aside()}<ActionLink href="/reports" label={es.home.reports} />{/snippet}
						</SectionLabel>
						<StackedBar
							segments={data.topCategories.map((c) => ({ share: c.share, tone: toneOf(c.color) }))}
						/>
					{/snippet}
					{#each data.topCategories as cat (cat.id)}
						{#snippet catValue()}
							<Amount
								cents={cat.net}
								currency={data.currency}
								tone={cat.net < 0 ? 'income' : 'expense'}
							/>
						{/snippet}
						<Row
							glyph={{ category: { icon: cat.icon, color: cat.color } }}
							title={cat.name}
							trailing={catValue}
							href={resolve(`categories/${cat.id}`)}
						/>
					{/each}
				</Group>
			{/if}

			{#if data.recent.length > 0}
				<Group labelledby="recent-heading" class="lg:col-span-2">
					{#snippet head()}
						<SectionLabel id="recent-heading" text={es.home.recent}>
							{#snippet aside()}<ActionLink
									href="/movements?currency={data.currency}&all=1"
									label={es.home.seeAll}
								/>{/snippet}
						</SectionLabel>
					{/snippet}
					{#each data.recent as m (m.id)}
						<MovementRow {m} date={m.dateLabel} />
					{/each}
				</Group>
			{/if}
		{/if}
	{/if}
</div>
