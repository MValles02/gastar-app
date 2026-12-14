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

<!-- Bleeds to the content edges (--gutter from the layout) so scrolled content hides under it. -->
<header
	class="-mx-(--gutter) mb-4 flex items-center gap-2 bg-background/92 px-(--gutter) pt-safe-top pb-3 backdrop-blur-lg tall:sticky tall:top-0 tall:z-9"
>
	{#if back}
		<CircleButton
			icon="chevron-left"
			tone="ghost"
			href={back}
			label={es.ui.back}
			onclick={goBack}
		/>
	{/if}
	<div class="min-w-0 flex-1">
		{#if eyebrow}<p class="font-size-xs text-muted-foreground">{eyebrow}</p>{/if}
		<!-- Long titles (a card, a source) wrap instead of truncating. -->
		<h1 class="font-display text-page font-medium tracking-title text-balance wrap-anywhere">
			{title}
		</h1>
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
		<a
			class="inline-flex size-control flex-none rounded-full no-underline"
			href={resolve('profile')}
			aria-label={es.ui.profile}
		>
			<Avatar.Root class="size-full">
				<Avatar.Fallback class="bg-primary text-primary-foreground font-semibold">
					{header.initials}
				</Avatar.Fallback>
			</Avatar.Root>
		</a>
	{/if}
</header>
