<script lang="ts">
	import { setContext, type Snippet } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import SectionLabel from '#lib/components/base/SectionLabel.svelte';

	/**
	 * A summary card: `top` (a month nav or status), an `eyebrow`, the content (an `Amount`) and a
	 * muted `caption` below. Names itself with `ariaLabel`, else with the visible caption. With `href`
	 * the whole card is a link; `indicator` marks it: `arrow` at the end of the eyebrow line,
	 * `chevron` at the card's end. `lead` (a glyph, a ring) or a chevron lays the card out as a row.
	 */
	let {
		eyebrow,
		caption,
		ariaLabel,
		align = 'start',
		href,
		indicator,
		lead,
		top,
		class: className = '',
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
		lead?: Snippet;
		top?: Snippet;
		/** Layout only (grid placement). */
		class?: string;
		children?: Snippet;
	} = $props();

	// Tells SectionLabel it is a card eyebrow (no gap, no indent).
	setContext(Symbol.for('card'), true);

	const captionId = $props.id();
	const row = $derived(!!lead || indicator === 'chevron');
</script>

{#snippet indicatorIcon(name: 'arrow-up-right' | 'chevron-right')}
	<span class="inline-flex flex-none text-muted-foreground"><Icon {name} size="sm" /></span>
{/snippet}

{#snippet inner()}
	{#if top}{@render top()}{/if}
	{#if eyebrow}
		{#if indicator === 'arrow'}
			<div class="flex items-center justify-between gap-2">
				<SectionLabel text={eyebrow} as="p" />
				{@render indicatorIcon('arrow-up-right')}
			</div>
		{:else}
			<SectionLabel text={eyebrow} as="p" />
		{/if}
	{/if}
	{#if children}{@render children()}{/if}
	{#if caption}<p
			id={ariaLabel ? undefined : captionId}
			class="font-size-sm wrap-anywhere text-muted-foreground"
		>
			{caption}
		</p>{/if}
{/snippet}

<!-- `tile`: a hook for the e2e specs. A hero Amount spans the card and starts at its edge. -->
<!-- eslint-disable svelte/no-navigation-without-resolve -- callers pass a resolved href -->
<svelte:element
	this={href ? 'a' : 'section'}
	{href}
	class={[
		'tile flex rounded-card border border-card-edge bg-card p-4 no-underline shadow-card *:data-[size=hero]:self-stretch *:data-[size=hero]:text-start',
		row ? 'flex-row items-center gap-3' : 'flex-col gap-1',
		align === 'center' && 'items-center text-center',
		href && 'active:bg-muted',
		className
	]}
	aria-label={ariaLabel}
	aria-labelledby={ariaLabel || !caption ? undefined : captionId}
>
	<!-- eslint-enable svelte/no-navigation-without-resolve -->
	{#if row}
		{#if lead}<span class="inline-flex flex-none">{@render lead()}</span>{/if}
		<div class="flex min-w-0 flex-1 flex-col gap-1">{@render inner()}</div>
		{#if indicator === 'chevron'}{@render indicatorIcon('chevron-right')}{/if}
	{:else}
		{@render inner()}
	{/if}
</svelte:element>
