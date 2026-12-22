<script lang="ts">
	import { resolve } from '$app/paths';
	import Amount from '#lib/components/base/Amount.svelte';
	import Row from '#lib/components/base/Row.svelte';
	import { es } from '#lib/copy/es.ts';
	import type { RecurringStatus } from '#lib/plan.ts';
	import type { CategoryIconKey, SwatchKey } from '#lib/appearance.ts';
	import type { Currency } from '#lib/money.ts';

	type Rule = {
		id: string;
		type: string;
		description: string;
		amount: number;
		currency: Currency;
		accountName: string;
		day: number;
		categoryIcon: CategoryIconKey | null;
		categoryColor: SwatchKey | null;
	} & (
		| { status: RecurringStatus; label: string; until: string | null; reason?: undefined }
		| { reason: string; status?: undefined; label?: undefined; until?: undefined }
	);

	let { row }: { row: Rule } = $props();
	const r = $derived(row);
</script>

{#snippet trailing()}
	{#if r.reason}
		<Amount cents={r.amount} currency={r.currency} />
	{:else}
		<Amount
			cents={r.type === 'income' ? r.amount : -r.amount}
			currency={r.currency}
			tone={r.type === 'income' ? 'income' : 'expense'}
		/>
	{/if}
{/snippet}

{#snippet paid()}
	<span class="text-muted-foreground">
		{r.label}{r.until ? ` · ${es.plan.recurring.until(r.until)}` : ''}
	</span>
{/snippet}

<Row
	href={resolve(`plan/recurring/${r.id}`)}
	glyph={{
		category:
			r.categoryIcon || r.categoryColor ? { icon: r.categoryIcon, color: r.categoryColor } : null
	}}
	title={r.description}
	{trailing}
	subtitle={r.reason ??
		(r.status === 'paid'
			? paid
			: es.plan.recurring.meta(r.day, r.until ? es.plan.recurring.until(r.until) : r.accountName))}
	dimmed={!!r.reason}
/>
