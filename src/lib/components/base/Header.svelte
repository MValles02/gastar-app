<script lang="ts">
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import * as Avatar from '#lib/components/ui/avatar/index.js';
	import CircleButton from '#lib/components/base/CircleButton.svelte';
	import { es } from '#lib/copy/es.ts';
	import { backOrUp } from '#lib/nav-stack.svelte.ts';
	import { isModifiedClick } from '#lib/open-shallow.ts';

	/**
	 * The sticky top bar, in one of two patterns with the same title size. A tab screen (no `back`):
	 * [eyebrow over the title] [Avisos, a dot when there are alerts] [profile]. A sub-page (`back`):
	 * [‹] [title] [`action`]; ‹ returns to the previous screen, or goes up to `back` (resolved) when
	 * there is none (a fresh load).
	 */
	let {
		title,
		eyebrow,
		back,
		action
	}: {
		title: string;
		eyebrow?: string;
		back?: string;
		/** Sub-page only: a pill action at the right end (e.g. "Agregar"). */
		action?: Snippet;
	} = $props();

	// From the (app) layout load; missing only if that load failed (error page).
	const header = $derived(page.data.header);
	const alertCount = $derived(page.data.alertCount ?? 0);

	function goBack(e: MouseEvent) {
		if (isModifiedClick(e) || !back) return;
		e.preventDefault();
		backOrUp(back);
	}
</script>

<header class="top-bar">
	{#if back}
		<CircleButton
			icon="chevron-left"
			tone="ghost"
			href={back}
			label={es.ui.back}
			data-edge-back
			onclick={goBack}
		/>
	{/if}
	<div class="titles">
		{#if eyebrow}<p class="eyebrow">{eyebrow}</p>{/if}
		<h1>{title}</h1>
	</div>
	{#if back}
		{@render action?.()}
	{:else if header}
		<CircleButton
			icon="bell"
			tone="surface"
			href={resolve('notifications')}
			label={alertCount > 0 ? es.ui.alertsCount(alertCount) : es.ui.alerts}
			dot={alertCount > 0}
			alert={alertCount > 0 ? page.data.alertTone : null}
		/>
		<a class="avatar" href={resolve('profile')} aria-label={es.ui.profile}>
			<Avatar.Root class="size-full">
				<Avatar.Fallback class="bg-primary text-primary-foreground font-semibold">
					{header.initials}
				</Avatar.Fallback>
			</Avatar.Root>
		</a>
	{/if}
</header>

<style>
	/* Bleeds to the content edges (--gutter from the layout) so scrolled content hides under it. */
	.top-bar {
		display: flex;
		align-items: center;
		gap: var(--space-2);
		margin: 0 calc(var(--gutter) * -1) var(--space-4);
		padding: calc(var(--space-4) + env(safe-area-inset-top)) var(--gutter) var(--space-3);
		background: color-mix(in srgb, var(--bg) var(--tint-header), transparent);
		-webkit-backdrop-filter: var(--backdrop-header);
		backdrop-filter: var(--backdrop-header);
		/* Crossfades in place while the page underneath slides (page transitions, app.css). */
		view-transition-name: page-header;
	}

	/* Sticky only with room to spare: `em` here is the browser's text size, so large text or zoom turns it off (WCAG 2.4.11, 1.4.10). */
	@media (min-height: 40em) {
		.top-bar {
			position: sticky;
			top: 0;
			z-index: 9;
		}
	}

	.titles {
		flex: 1;
		min-width: 0;
	}

	.eyebrow {
		font-size: var(--font-size-xs);
		color: var(--text-muted);
	}

	/* Long titles (a card, a source) wrap instead of truncating. */
	h1 {
		overflow-wrap: anywhere;
		font-family: var(--font-display);
		font-size: var(--font-size-xl);
		font-weight: 500;
		letter-spacing: -0.015em;
		line-height: 1.2;
		text-wrap: balance;
	}

	.avatar {
		flex: none;
		display: inline-flex;
		width: var(--size-control);
		height: var(--size-control);
		border-radius: 50%;
		text-decoration: none;
	}
</style>
