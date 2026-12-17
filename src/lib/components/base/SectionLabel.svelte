<script lang="ts">
	import { getContext, type Snippet } from 'svelte';
	import CircleButton from '#lib/components/base/CircleButton.svelte';

	/**
	 * Label of a section: a small uppercase muted line (h2 by default) with an optional `aside` (a
	 * group total or a "Ver todos" link) and/or an `action` (a small "+" button, `label` is its
	 * accessible name) at the right of the same line. Outside a card it keeps a gap below and an
	 * indent; inside a Tile/Group (an eyebrow) it keeps neither.
	 */
	let {
		text,
		as = 'h2',
		id,
		aside,
		action
	}: {
		text: string;
		as?: 'h2' | 'h3' | 'p';
		id?: string;
		aside?: Snippet;
		action?: { href: string; label: string };
	} = $props();

	const inCard = getContext<boolean | undefined>(Symbol.for('card')) ?? false;
</script>

<div
	class={[
		'flex min-w-0 flex-nowrap items-center justify-between gap-x-2 *:min-w-0',
		!inCard && 'mb-2.5 px-2'
	]}
>
	<svelte:element
		this={as}
		{id}
		class="truncate font-size-xs font-semibold tracking-label text-muted-foreground uppercase"
	>
		{text}
	</svelte:element>
	{#if aside}{@render aside()}{/if}
	{#if action}
		<CircleButton icon="plus" tone="ghost" size="sm" href={action.href} label={action.label} />
	{/if}
</div>
