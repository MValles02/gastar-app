<script lang="ts">
	import { resolve } from '$app/paths';
	import { toneOf } from '#lib/appearance.ts';
	import { es } from '#lib/copy/es.ts';
	import { balanceTone, formatMoney, signTone } from '#lib/money.ts';
	import { openShallow } from '#lib/open-shallow.ts';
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
</script>

<svelte:head>
	<title>{es.home.docTitle}</title>
</svelte:head>

<Header variant="home" title={es.home.greeting(data.header.firstName)} />

<div class="dashboard">
	{#if !data.hasAnyAccount}
		<div class="fill">
			<EmptyState icon="accounts" text={es.home.empty}>
				{#snippet action()}
					<Button
						href={resolve('accounts/new')}
						onclick={(e) => openShallow(e, resolve('accounts/new'), 'newAccount')}
					>
						{es.accounts.create}
					</Button>
				{/snippet}
			</EmptyState>
		</div>
	{:else}
		{#if data.pendingImports}
			<a class="pending" href={resolve('imports')}>
				<span class="dot" aria-hidden="true"></span>
				<span>{es.home.pending(data.pendingImports)}</span>
				<Icon name="chevron-right" size="sm" />
			</a>
		{/if}

		<div class="available-head">
			{#if data.hasCurrencyAccount && data.plan?.summary}<SectionLabel
					id="available-heading"
					text={es.home.available}
				/>{/if}
			<CurrencyTabs value={data.currency} variant="text" />
		</div>

		{#if !data.hasCurrencyAccount}
			<EmptyState icon="accounts" text={es.home.noCurrencyAccounts(data.currencyWord)} />
		{:else}
			{#if data.plan?.summary}
				<section class="hero" aria-labelledby="available-heading">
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
				<Tile eyebrow={es.home.available} href={resolve('plan/setup')} indicator="chevron">
					<p class="muted">{es.home.noPlan}</p>
				</Tile>
			{/if}

			<div class="grid">
				<Tile eyebrow={es.home.balance} href={resolve('accounts')} indicator="arrow">
					<Amount
						size="tile"
						as="p"
						cents={data.balance}
						currency={data.currency}
						tone={balanceTone(data.balance)}
					/>
				</Tile>
				<Tile eyebrow={es.home.result}>
					<Amount
						size="tile"
						as="p"
						cents={data.monthNet}
						currency={data.currency}
						tone={signTone(data.monthNet)}
					/>
				</Tile>
			</div>

			{#if data.bills}
				{@const b = data.bills}
				<Tile eyebrow={es.home.bills} href={resolve('plan')} indicator="chevron">
					{#snippet lead()}
						<Meter
							shape="ring"
							tone="primary"
							percent={b.total > 0 ? (b.paid / b.total) * 100 : 0}
						/>
					{/snippet}
					<p class="value">
						{es.home.billsValue(
							formatMoney(b.paid, data.currency),
							formatMoney(b.total, data.currency)
						)}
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
							onclick={(e) => openShallow(e, resolve(`categories/${cat.id}`), 'category')}
						/>
					{/each}
				</Group>
			{/if}

			{#if data.recent.length > 0}
				<Group labelledby="recent-heading">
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

<style>
	.available-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.available-head > :global(:last-child) {
		margin-inline-start: auto;
	}

	.dashboard {
		display: flex;
		flex-direction: column;
		gap: var(--space-5);
	}

	.fill {
		display: flex;
		align-items: center;
		justify-content: center;
		min-height: var(--size-empty-fill);
	}

	/* Inicio's Disponible is bigger than other heroes; Amount still shrinks to fit. */
	.hero {
		--font-size-hero: 3.5rem;
	}

	.dashboard :global(.amount[data-size='tile']) {
		font-size: var(--font-size-value);
	}

	.muted {
		color: var(--text-muted);
	}

	.value {
		font-family: var(--font-display);
		font-size: var(--font-size-value);
		font-weight: 500;
		white-space: nowrap;
	}

	.grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: var(--space-3);
	}

	.pending {
		display: inline-flex;
		align-items: center;
		align-self: flex-start;
		gap: var(--space-2);
		min-height: var(--tap-target);
		padding-inline: var(--space-4);
		border: 1px solid var(--border);
		border-radius: var(--radius-pill);
		background: var(--surface);
		color: var(--text);
		font-size: var(--font-size-sm);
		font-weight: 500;
		text-decoration: none;
	}

	.pending:focus-visible {
		outline: 2px solid var(--ring);
		outline-offset: 2px;
	}

	.dot {
		width: var(--space-2);
		height: var(--space-2);
		border-radius: 50%;
		background: var(--link);
	}
</style>
