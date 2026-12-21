<script lang="ts">
	import Amount from '#lib/components/base/Amount.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { es } from '#lib/copy/es.ts';
	import type { Currency } from '#lib/money.ts';
	import { PLAN_CURRENCY } from '#lib/plan.ts';
	import type { PageData } from './$types';

	/** The wizard's last step: the plan's figures, one per line, and a warning when spending does not fit. */
	let { summary }: { summary: NonNullable<PageData['summary']> } = $props();

	const LINE = 'flex min-h-12 items-center justify-between gap-3';
	const LABEL = 'font-medium text-muted-foreground';
	const VALUE = 'm-0 font-medium tabular-nums';
	// The last figure, what is left for spending, reads in full contrast.
	const SUM = 'm-0 font-semibold text-foreground tabular-nums';
</script>

{#snippet figure(
	label: string,
	cents: number,
	tone?: 'income' | 'expense',
	currency: Currency = PLAN_CURRENCY
)}
	<div class={LINE}>
		<dt class={LABEL}>{label}</dt>
		<dd class={VALUE}><Amount {cents} {currency} {tone} /></dd>
	</div>
{/snippet}

<dl class="m-0 rounded-card border border-card-edge bg-card px-5 font-size-sm shadow-card">
	{@render figure(es.plan.income, summary.income, 'income')}
	{@render figure(es.plan.bills, -summary.bills, 'expense')}
	{@render figure(es.plan.savings.title, summary.savings)}
	{#each summary.limits as l (l.categoryId)}
		{@render figure(es.plan.setup.limitOf(l.name), l.amount, 'expense', l.currency)}
	{:else}
		<div class={LINE}>
			<dt class={LABEL}>{es.plan.limits.title}</dt>
			<dd class={VALUE}>{es.plan.setup.noLimits}</dd>
		</div>
	{/each}
	<div class={LINE}>
		<dt class={SUM}>{es.plan.setup.forSpending}</dt>
		<dd class={SUM}><Amount cents={summary.forSpending} currency={PLAN_CURRENCY} /></dd>
	</div>
</dl>
{#if summary.forSpending < 0}
	<!-- A warning, not an error: muted box, alert icon in the text colour. -->
	<p class="flex items-center gap-2 rounded-lg bg-muted px-4 py-3 font-size-sm font-medium">
		<Icon name="alert" size="sm" />{es.plan.setup.overBudget}
	</p>
{/if}
