<script lang="ts">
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

	const PERCENT = { over: 'text-destructive', warn: 'text-warning' };
</script>

<svelte:head>
	<title>{es.ui.docTitle(es.notifications.title)}</title>
</svelte:head>

<Header title={es.notifications.title} back={resolve('')} />

<div class="flex flex-col gap-6">
	{#if data.items.length === 0}
		<EmptyState icon="check" text={es.notifications.empty} />
	{:else}
		<Group>
			{#each data.items as n (n.id)}
				{#snippet figure()}
					<span class={PERCENT[n.tone as keyof typeof PERCENT]}>{n.figure.percent}%</span>
				{/snippet}
				<Row
					href={n.href}
					glyph={n.kind === 'plan'
						? { icon: 'plan', tone: 'neutral' }
						: { category: { icon: n.icon, color: n.color } }}
					title={n.name}
					subtitle={reference(n.reference)}
					trailing={figure}
				/>
			{/each}
		</Group>
	{/if}
</div>
