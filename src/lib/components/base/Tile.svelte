<script lang="ts">
	import { setContext, type Snippet } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import SectionLabel from '#lib/components/base/SectionLabel.svelte';

	/**
	 * A summary card: `top` (a month nav or status), an `eyebrow`, the content (an `Amount`) and a
	 * muted `caption` below. Names itself with `ariaLabel`, else with the visible caption. With `href`
	 * the whole card is a link; `indicator` marks it: `arrow` at the end of the eyebrow line,
	 * `chevron` at the card's end. `lead` (a glyph, a ring) or a chevron lays the card out as a row.
	 * `onclick` applies to the link variant only (a drawer opener calls `openShallow` from it).
	 */
	let {
		eyebrow,
		caption,
		ariaLabel,
		align = 'start',
		href,
		indicator,
		onclick,
		lead,
		top,
		children
	}: {
		eyebrow?: string;
		caption?: string;
		/** Names the section; without it the visible `caption` does. */
		ariaLabel?: string;
		align?: 'start' | 'center';
		/** Already resolved: the card becomes a link. */
		href?: string;
		indicator?: 'arrow' | 'chevron';
		onclick?: (e: MouseEvent) => void;
		lead?: Snippet;
		top?: Snippet;
		children?: Snippet;
	} = $props();

	// Tells SectionLabel it is a card eyebrow (no gap, no indent).
	setContext(Symbol.for('card'), true);

	const captionId = $props.id();
	const row = $derived(!!lead || indicator === 'chevron');
</script>

{#snippet inner()}
	{#if top}{@render top()}{/if}
	{#if eyebrow}
		{#if indicator === 'arrow'}
			<div class="eyebrow-line">
				<SectionLabel text={eyebrow} as="p" />
				<span class="indicator"><Icon name="arrow-up-right" size="sm" /></span>
			</div>
		{:else}
			<SectionLabel text={eyebrow} as="p" />
		{/if}
	{/if}
	{#if children}{@render children()}{/if}
	{#if caption}<p id={ariaLabel ? undefined : captionId} class="caption">{caption}</p>{/if}
{/snippet}

<!-- eslint-disable svelte/no-navigation-without-resolve -- callers pass a resolved href -->
<svelte:element
	this={href ? 'a' : 'section'}
	{href}
	{...href ? { onclick } : {}}
	class="tile"
	data-align={align}
	data-row={row ? '' : undefined}
	aria-label={ariaLabel}
	aria-labelledby={ariaLabel || !caption ? undefined : captionId}
>
	<!-- eslint-enable svelte/no-navigation-without-resolve -->
	{#if row}
		{#if lead}<span class="lead">{@render lead()}</span>{/if}
		<div class="stack">{@render inner()}</div>
		{#if indicator === 'chevron'}<span class="indicator"
				><Icon name="chevron-right" size="sm" /></span
			>{/if}
	{:else}
		{@render inner()}
	{/if}
</svelte:element>

<style>
	.tile {
		display: flex;
		flex-direction: column;
		gap: var(--space-1);
		padding: var(--space-4);
		background: var(--surface);
		border: 1px solid var(--card-edge);
		border-radius: var(--radius-card);
		box-shadow: var(--shadow-1);
		color: inherit;
		text-decoration: none;
	}

	a.tile {
		-webkit-tap-highlight-color: transparent;
	}

	a.tile:active {
		background: var(--muted);
	}

	a.tile:focus-visible {
		outline: 2px solid var(--ring);
		outline-offset: 2px;
	}

	.tile[data-row] {
		flex-direction: row;
		align-items: center;
		gap: var(--space-3);
	}

	.stack {
		display: flex;
		flex: 1 1 0;
		flex-direction: column;
		gap: var(--space-1);
		min-width: 0;
	}

	.lead {
		display: inline-flex;
		flex: none;
	}

	.eyebrow-line {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-2);
	}

	.indicator {
		display: inline-flex;
		flex: none;
		color: var(--text-muted);
	}

	.tile[data-align='center'] {
		align-items: center;
		text-align: center;
	}

	.tile > :global(.amount[data-size='hero']) {
		align-self: stretch;
		text-align: center;
	}

	.caption {
		font-size: var(--font-size-sm);
		color: var(--text-muted);
	}
</style>
