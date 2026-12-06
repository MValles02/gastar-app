<script lang="ts">
	import { setContext, type Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';

	/**
	 * A card of stacked `Row`s (lists, detail screens and forms). A caller's `<li class="bad">` gets a
	 * left `--negative` bar, or a full `--negative` outline with `outlineErrors` (the drawers). With a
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
</script>

{#if head}
	<section class={['group', className]} aria-labelledby={labelledby}>
		<div class="head">{@render head()}</div>
		<ul role="list" class={['list', outlineErrors && 'outline-errors']} {...rest}>
			{@render children()}
		</ul>
	</section>
{:else}
	<ul
		role="list"
		class={['group', className, outlineErrors && 'outline-errors']}
		aria-labelledby={labelledby}
		{...rest}
	>
		{@render children()}
	</ul>
{/if}

<style>
	.group {
		list-style: none;
		margin: 0;
		padding: 0;
		overflow: hidden;
		background: var(--surface);
		border: 1px solid var(--card-edge);
		border-radius: var(--radius-card);
		box-shadow: var(--shadow-1);
	}

	.list {
		list-style: none;
		margin: 0;
		padding: 0;
	}

	.head {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		padding: var(--space-4) var(--space-row-x) var(--space-2);
	}

	.group > :global(li + li),
	.list > :global(li + li) {
		border-top: 1px solid var(--border);
	}

	.group > :global(li.bad),
	.list > :global(li.bad) {
		box-shadow: inset 3px 0 0 var(--negative);
	}

	.outline-errors > :global(li.bad) {
		box-shadow: inset 0 0 0 1.5px var(--negative);
	}
</style>
