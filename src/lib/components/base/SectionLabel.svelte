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
		action?: { href: string; label: string; onclick?: (e: MouseEvent) => void };
	} = $props();

	const inCard = getContext<boolean | undefined>(Symbol.for('card')) ?? false;
</script>

<div class="section-label" class:in-card={inCard}>
	<svelte:element this={as} {id} class="text">{text}</svelte:element>
	{#if aside}{@render aside()}{/if}
	{#if action}
		<CircleButton
			icon="plus"
			tone="ghost"
			size="sm"
			href={action.href}
			label={action.label}
			onclick={action.onclick}
		/>
	{/if}
</div>

<style>
	.section-label {
		display: flex;
		flex-wrap: nowrap;
		align-items: center;
		justify-content: space-between;
		gap: 0 var(--space-2);
		min-width: 0;
	}

	.section-label:not(.in-card) {
		margin-bottom: 0.625rem;
		padding-inline: var(--space-2);
	}

	.section-label > :global(*) {
		min-width: 0;
	}

	.text {
		font-size: var(--font-size-xs);
		font-weight: 600;
		letter-spacing: var(--tracking-label);
		text-transform: uppercase;
		color: var(--text-muted);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
</style>
