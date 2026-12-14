<script lang="ts">
	import CircleButton from '#lib/components/base/CircleButton.svelte';
	import { es } from '#lib/copy/es.ts';
	import { markReplace } from '#lib/nav-stack.svelte.ts';

	/** Capsule "‹ Mes ›"; `nextHref` is null on the current month, which disables the forward arrow. */
	let {
		label,
		prevHref,
		nextHref,
		onnavigate
	}: {
		label: string;
		prevHref: string;
		nextHref: string | null;
		/** Replaces the default markReplace click handling (e.g. a drawer's shallow route). */
		onnavigate?: (e: MouseEvent, href: string) => void;
	} = $props();
</script>

<nav class="nav" aria-label={es.ui.month}>
	<CircleButton
		icon="chevron-left"
		tone="ghost"
		size="sm"
		href={prevHref}
		label={es.ui.prevMonth}
		data-sveltekit-replacestate
		onclick={(e) => (onnavigate ? onnavigate(e, prevHref) : markReplace(e))}
	/>
	<p class="month-label">{label}</p>
	{#if nextHref === null}
		<CircleButton icon="chevron-right" tone="ghost" size="sm" label={es.ui.nextMonth} disabled />
	{:else}
		<CircleButton
			icon="chevron-right"
			tone="ghost"
			size="sm"
			href={nextHref}
			label={es.ui.nextMonth}
			data-sveltekit-replacestate
			onclick={(e) => (onnavigate ? onnavigate(e, nextHref) : markReplace(e))}
		/>
	{/if}
</nav>

<style>
	.nav {
		display: inline-flex;
		align-items: center;
		gap: var(--space-1);
		padding: var(--space-1);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-pill);
		background: var(--color-card);
	}

	.month-label {
		min-width: 0;
		padding-inline: var(--space-2);
		text-align: center;
		font-size: var(--text-sm);
		font-weight: 600;
	}
</style>
