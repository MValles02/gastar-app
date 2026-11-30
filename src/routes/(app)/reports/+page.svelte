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
	import { openShallow } from '#lib/open-shallow.ts';
	import { toneOf, type Tone } from '#lib/appearance.ts';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const hasMovements = $derived(data.bars?.some((b) => b.income !== 0 || b.outcome !== 0) ?? false);

	const money = (c: number) => formatMoney(c, data.currency);
	// Spending is negated so Amount shows it as an outcome (red); zero stays neutral.
	const neg = (c: number) => (c === 0 ? 0 : -c);
	// The category's own swatch, as in the Categorías list (no colour = the badge default); "Otros" is neutral.
	const sliceTone = (s: { id: string; color: string | null }): Tone =>
		s.id === 'other' ? 'muted' : toneOf(s.color);
</script>

<svelte:head>
	<title>{es.ui.docTitle(es.reports.title)}</title>
</svelte:head>

<Header variant="tab" title={es.reports.title} />

<div class="page">
	<div class="controls">
		<CurrencyTabs value={data.currency} variant="text" />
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
				<Button
					href={resolve('accounts/new')}
					onclick={(e) => openShallow(e, resolve('accounts/new'), 'newAccount')}
					>{es.accounts.create}</Button
				>
			{/snippet}
		</EmptyState>
	{:else}
		{@const max = Math.max(1, ...data.bars.flatMap((b) => [b.income, b.outcome]))}
		{#if !hasMovements}
			<EmptyState icon="chart" text={es.reports.noMovements(CURRENCY_NAME[data.currency])} />
		{:else}
			<div class="figures">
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
				<Tile ariaLabel={es.reports.outcome} eyebrow={es.reports.outcome}>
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
				<ul class="bars">
					{#each data.bars as b (b.ym)}
						<li class:current={b.ym === data.nav.ym}>
							<a
								data-press
								href={resolve(`reports?month=${b.ym}`)}
								data-sveltekit-replacestate
								onclick={markReplace}
								aria-current={b.ym === data.nav.ym ? 'true' : undefined}
								aria-label={es.reports.barLabel(b.label, money(b.income), money(b.outcome))}
							>
								<span class="cols" aria-hidden="true">
									{#if b.income > 0}<span class="slot"
											><span class="bar in" style:--h="{(b.income / max) * 100}%"></span></span
										>{/if}{#if b.outcome > 0}<span class="slot"
											><span class="bar out" style:--h="{(b.outcome / max) * 100}%"></span></span
										>{/if}
								</span>
								<span class="bar-label" aria-hidden="true">{b.label}</span>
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
							segments={data.slices.map((s) => ({ share: s.percent / 100, tone: sliceTone(s) }))}
						/>
					{/if}
				{/snippet}
				{#if data.slices.length === 0}
					<li class="empty-card">{es.reports.noExpenses}</li>
				{/if}
				{#each data.slices as s (s.id)}
					{#snippet sliceValue()}
						<span class="pct">{s.percent}%</span>
						<Amount cents={s.amount} currency={data.currency} tone="expense" />
					{/snippet}
					<Row
						href={s.id === 'other' ? undefined : resolve(`categories/${s.id}?month=${data.nav.ym}`)}
						glyph={s.id === 'other'
							? { icon: 'categories', tone: 'neutral' }
							: { category: { icon: s.icon ?? null, color: s.color } }}
						onclick={(e) =>
							openShallow(e, resolve(`categories/${s.id}?month=${data.nav.ym}`), 'category')}
						title={s.name}
						trailing={sliceValue}
					/>
				{/each}
			</Group>
		{/if}
	{/if}
</div>

<style>
	.page {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: var(--space-5);
	}

	.controls {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-2);
	}

	/* Resultado spans the grid; Ingresos and Gastos sit side by side beneath it. */
	.figures {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: var(--space-3);
	}

	.figures > :global(:first-child) {
		grid-column: 1 / -1;
	}

	/* Bleeds to the card edges so each month link stays at least 2.75rem wide at 320px. */
	.bars {
		list-style: none;
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(var(--tap-target), 1fr));
		margin: 0 calc(-1 * var(--space-4));
		padding: 0;
	}

	.bars a {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--space-2);
		min-height: var(--tap-target);
		padding: var(--space-2) 0 0.375rem;
		border-radius: var(--radius);
		text-decoration: none;
		color: var(--text-muted);
	}

	/* Touch: data-pressed (src/lib/press.ts); mouse: :active. */
	.bars a:global([data-pressed]) {
		background: var(--muted);
	}

	@media (hover: hover) and (pointer: fine) {
		.bars a:active {
			background: var(--muted);
		}
	}

	.cols {
		display: flex;
		align-items: flex-end;
		justify-content: center;
		gap: 4px;
		height: 7.5rem;
		opacity: 0.38;
	}

	.current .cols {
		opacity: 1;
	}

	/* Each bar is full height, slid down inside its clipping slot (at least 2px shows): the height
	   changes as a transform, and the rounded top keeps its shape. */
	.slot {
		width: 10px;
		height: 100%;
		overflow: hidden;
		border-radius: 4px 4px 1px 1px;
	}

	.bar {
		display: block;
		height: 100%;
		border-radius: 4px 4px 1px 1px;
		transform: translateY(min(calc(100% - var(--h)), calc(100% - 2px)));
	}

	@media (prefers-reduced-motion: no-preference) {
		.bar {
			transition: transform var(--dur-slow) var(--ease-out);
		}
	}

	.in {
		background: var(--positive);
	}

	.out {
		background: var(--negative);
	}

	.bar-label {
		font-size: var(--font-size-xs);
		font-weight: 500;
		text-align: center;
	}

	.current .bar-label {
		color: var(--text);
		font-weight: 600;
	}

	/* The share sits beside the amount, muted. */
	.pct {
		margin-right: var(--space-2);
		font-size: var(--font-size-sm);
		font-weight: 400;
		color: var(--text-muted);
	}

	.empty-card {
		display: flex;
		align-items: center;
		min-height: 3.5rem;
		padding: 0 var(--space-4);
		font-size: var(--font-size-sm);
		color: var(--text-muted);
	}
</style>
