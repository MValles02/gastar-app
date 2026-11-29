<script lang="ts">
	import Amount from '#lib/components/base/Amount.svelte';
	import EmptyState from '#lib/components/base/EmptyState.svelte';
	import Group from '#lib/components/base/Group.svelte';
	import Header from '#lib/components/base/Header.svelte';
	import Row from '#lib/components/base/Row.svelte';
	import { es } from '#lib/copy/es.ts';
	import { formatMoney } from '#lib/money.ts';
	import { resolve } from '$app/paths';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	type Item = PageData['items'][number];

	const reference = (r: Item['reference']) =>
		r.type === 'limit'
			? es.notifications.limit(formatMoney(r.amount, r.currency))
			: es.notifications[r.type];
</script>

<svelte:head>
	<title>{es.ui.docTitle(es.notifications.title)}</title>
</svelte:head>

<Header title={es.notifications.title} back={{ href: resolve(''), label: es.notifications.back }} />

<div class="page">
	{#if data.items.length === 0}
		<EmptyState icon="check" text={es.notifications.empty} />
	{:else}
		<Group>
			{#each data.items as n (n.id)}
				{#snippet figure()}
					{#if 'cents' in n.figure}
						<Amount cents={n.figure.cents} currency={n.figure.currency} tone="expense" />
					{:else}
						<span class="percent" data-tone="warning">{Math.round(n.figure.percent * 100)}%</span>
					{/if}
				{/snippet}
				<Row
					href={n.href}
					glyph={n.kind === 'plan'
						? { icon: 'plan', tone: 'neutral' }
						: { category: { icon: n.icon, color: n.color } }}
					title={n.name}
					subtitle={reference(n.reference)}
					trailing={figure}
					chevron
				/>
			{/each}
		</Group>
	{/if}
</div>

<style>
	.page {
		display: flex;
		flex-direction: column;
		gap: var(--space-5);
	}

	.percent {
		color: var(--tone);
	}
</style>
