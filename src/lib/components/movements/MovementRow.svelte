<script lang="ts">
	import type { Currency } from '#lib/money.ts';
	import { resolve } from '$app/paths';
	import type { CategoryIconKey, SwatchKey } from '#lib/appearance.ts';
	import { highlight } from '#lib/highlight.svelte.ts';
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
	<span class="flex min-w-0">
		<span class="min-w-0 truncate">{where}</span>{#if date}<span class="flex-none">
				&nbsp;· {date}
			</span>{/if}
	</span>
{/snippet}

<!-- "Categoría · Cuenta · día" on the left, the amount alone on the right. Just saved: a primary tint
     behind the row, held while `highlight` flags it, then faded out (an opacity transition, so a new
     highlight retargets instead of restarting). -->
<Row
	{item}
	class={[
		'relative isolate before:pointer-events-none before:absolute before:inset-0 before:-z-1 before:bg-primary/14',
		highlighted
			? 'before:opacity-100'
			: 'before:opacity-0 before:transition-opacity before:duration-1200 before:ease-out'
	]}
	href={resolve(`movements/${m.id}`)}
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
