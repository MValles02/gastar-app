<script lang="ts">
	import { setContext, type Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';

	/**
	 * A card of stacked `Row`s (lists, detail screens and forms). A caller's `<li data-invalid>` gets a
	 * left destructive bar, or a full destructive outline with `outlineErrors` (the drawers). With a
	 * `head` snippet (a label plus a link or a chart) the card is a `<section>` named by `labelledby`
	 * (the id of the label inside `head`): the head sits on top, the rows in a list below it.
	 */
	let {
		labelledby,
		outlineErrors = false,
		head,
		class: className = '',
		children,
		...rest
	}: HTMLAttributes<HTMLUListElement> & {
		labelledby?: string;
		outlineErrors?: boolean;
		head?: Snippet;
		children: Snippet;
	} = $props();

	// Tells SectionLabel it is inside a card (no gap, no indent).
	setContext(Symbol.for('card'), true);

	const CARD =
		'overflow-hidden rounded-card border border-card-edge bg-card shadow-card list-none p-0';
	const LIST = $derived([
		'list-none p-0 [&>li+li]:border-t [&>li+li]:border-border',
		outlineErrors
			? '[&>li[data-invalid]]:shadow-error-outline'
			: '[&>li[data-invalid]]:shadow-error-bar'
	]);
</script>

{#if head}
	<section class={[CARD, className]} aria-labelledby={labelledby}>
		<div class="flex flex-col gap-2 px-row-x pt-4 pb-2">{@render head()}</div>
		<ul role="list" class={LIST} {...rest}>
			{@render children()}
		</ul>
	</section>
{:else}
	<ul role="list" class={[CARD, LIST, className]} aria-labelledby={labelledby} {...rest}>
		{@render children()}
	</ul>
{/if}
