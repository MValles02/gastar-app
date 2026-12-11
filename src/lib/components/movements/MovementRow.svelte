<script lang="ts">
	import type { Currency } from '#lib/money.ts';
	import { resolve } from '$app/paths';
	import type { CategoryIconKey, SwatchKey } from '#lib/appearance.ts';
	import { highlight } from '#lib/highlight.svelte.ts';
	import { openShallow } from '#lib/open-shallow.ts';
	import Row from '#lib/components/base/Row.svelte';
	import Amount from '#lib/components/base/Amount.svelte';

	let {
		m,
		date,
		item = true
	}: {
		m: {
			id: string;
			type: 'income' | 'outcome' | 'transfer';
			description: string;
			amount: number;
			currency: Currency;
			accountName: string;
			destinationAccountName: string | null;
			categoryName?: string | null;
			categoryIcon: CategoryIconKey | null;
			categoryColor: SwatchKey | null;
		};
		/** Pre-formatted day; omitted where a group header already shows it. */
		date?: string;
		/** false: the caller supplies the <li> (an animated list item). */
		item?: boolean;
	} = $props();

	const where = $derived(
		m.type === 'transfer'
			? `${m.accountName} → ${m.destinationAccountName}`
			: [m.categoryName, m.accountName].filter(Boolean).join(' · ')
	);
	const highlighted = $derived(highlight.id === m.id);

	// Only a click on the link opens the detail drawer over the list.
	const onclick = (e: MouseEvent) => openShallow(e, resolve(`movements/${m.id}`), 'movement');
</script>

{#snippet trailing()}
	<Amount
		cents={m.amount}
		currency={m.currency}
		tone={m.type === 'income' ? 'income' : m.type === 'outcome' ? 'expense' : 'transfer'}
	/>
{/snippet}

<!-- The day never truncates: only the category and account give way on a narrow phone. -->
{#snippet subtitle()}
	<span class="where">{where}</span>{#if date}<span class="day">&nbsp;· {date}</span>{/if}
{/snippet}

<!-- "Categoría · Cuenta · día" on the left, the amount alone on the right. -->
<Row
	{item}
	class={highlighted ? 'movement highlighted' : 'movement'}
	href={resolve(`movements/${m.id}`)}
	{onclick}
	glyph={m.type === 'transfer'
		? { icon: 'transfer', tone: 'transfer' }
		: {
				category:
					(m.categoryName ?? m.categoryIcon ?? m.categoryColor)
						? { icon: m.categoryIcon, color: m.categoryColor }
						: null
			}}
	title={m.description}
	{trailing}
	{subtitle}
/>

<style>
	/* Just saved: a primary tint behind the row, held while `highlight` flags it, then faded out
	   (an opacity transition, so a new highlight retargets instead of restarting). */
	:global(.movement) {
		position: relative;
		isolation: isolate;
	}

	:global(.movement)::before {
		content: '';
		position: absolute;
		inset: 0;
		z-index: -1;
		background: color-mix(in srgb, var(--primary) var(--tint-soft), transparent);
		opacity: 0;
		pointer-events: none;
		transition: opacity 1.2s var(--ease-out);
	}

	:global(.meta:has(> .where)) {
		display: flex;
	}

	.where {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.day {
		flex: none;
	}

	:global(.highlighted)::before {
		opacity: 1;
		transition: none;
	}
</style>
