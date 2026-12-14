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

<nav
	class="inline-flex items-center gap-1 rounded-full border border-border bg-card p-1"
	aria-label={es.ui.month}
>
	<CircleButton
		icon="chevron-left"
		tone="ghost"
		size="sm"
		href={prevHref}
		label={es.ui.prevMonth}
		data-sveltekit-replacestate
		onclick={(e) => (onnavigate ? onnavigate(e, prevHref) : markReplace(e))}
	/>
	<p class="min-w-0 px-2 text-center font-size-sm font-semibold">{label}</p>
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
