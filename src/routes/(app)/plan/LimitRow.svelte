<script lang="ts">
	import { resolve } from '$app/paths';
	import { toneOf } from '#lib/appearance.ts';
	import Amount from '#lib/components/base/Amount.svelte';
	import Meter from '#lib/components/base/Meter.svelte';
	import Row from '#lib/components/base/Row.svelte';
	import { es } from '#lib/copy/es.ts';
	import { formatMoney, type Currency } from '#lib/money.ts';
	import { wholePercent } from '#lib/plan.ts';

	type Limit = {
		categoryId: string;
		name: string;
		color: string | null;
		icon?: string | null;
		amount: number;
		currency: Currency;
		spent: number;
		over: boolean;
		fast: boolean;
	};

	/**
	 * One category limit as Inicio's category rows: glyph, name and what was spent, then the meter with
	 * the % of the limit beside it (kept off line 1 so the name has its width); the % and the meter
	 * follow the limit's tone (red over it, amber when spending fast). A click opens the limit's drawer.
	 */
	let { l }: { l: Limit } = $props();

	const pct = $derived(wholePercent(l.spent, l.amount));
	const tone = $derived(l.over ? 'expense' : l.fast ? 'warning' : toneOf(l.color));
</script>

{#snippet trailing()}<Amount cents={l.spent} currency={l.currency} tone="expense" />{/snippet}

{#snippet footer()}
	<span class="flex items-center gap-3">
		<span class="min-w-0 flex-1">
			<Meter
				percent={Math.min(100, pct)}
				{tone}
				label={es.plan.limits.meterLabel(l.name)}
				valueText={es.plan.limits.meterValue(
					formatMoney(l.spent, l.currency),
					formatMoney(l.amount, l.currency)
				)}
			/>
		</span>
		<span
			class="min-w-10 text-end font-size-sm leading-none font-medium tabular-nums text-(--tone) tone-{tone}"
		>
			{pct}%
		</span>
	</span>
{/snippet}

<Row
	href={resolve(`plan/limits/${l.categoryId}`)}
	glyph={{ category: { icon: l.icon ?? null, color: l.color } }}
	title={l.name}
	{trailing}
	{footer}
/>
