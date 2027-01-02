<script lang="ts">
	import { getContext, setContext, untrack, type Snippet } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import { Drawer as DrawerPrimitive } from 'vaul-svelte';
	import {
		DESKTOP_QUERY,
		DRAWER_CLOSE_MS,
		SHEET_KEYBOARD_MS,
		SWIPE_ASK_PX
	} from '#lib/constants.ts';
	import { drawers } from '#lib/drawer-open.svelte.ts';
	import { es } from '#lib/copy/es.ts';
	import * as Drawer from '#lib/components/ui/drawer/index.js';
	import CircleButton from '#lib/components/base/CircleButton.svelte';

	// A sheet rendered inside another one (its content, or a component in it) stacks over it.
	const IN_SHEET = Symbol.for('sheet');
	const insideSheet = getContext<boolean | undefined>(IN_SHEET) ?? false;
	setContext(IN_SHEET, true);
	// A sheet opened inside a Group/Tile is not itself a card: reset SectionLabel's card context.
	setContext(Symbol.for('card'), false);

	let {
		title,
		open = $bindable(false),
		onopen,
		onclose,
		onclosed,
		blocked = () => false,
		onblocked,
		nested = insideSheet,
		variant = 'auto',
		bare = false,
		initialFocus,
		footer,
		children
	}: {
		title: string;
		open?: boolean;
		/** Runs each time it opens, however it was opened (e.g. to re-seed staged values). */
		onopen?: () => void;
		onclose?: () => void;
		/** Runs once the close animation has ended (focus is back on the trigger by then). */
		onclosed?: () => void;
		/** While true, the X, the scrim, a swipe and Escape call `onblocked` and the sheet stays open. */
		blocked?: () => boolean;
		onblocked?: () => void;
		/** Stacks over the sheet this one is rendered inside (vaul nested drawer): the one below stays put. Default: whether it is inside one. */
		nested?: boolean;
		/** `auto` hugs its content (capped); `tall` is a fixed tall sheet. */
		variant?: 'auto' | 'tall';
		/** No padded scroll wrapper: the children lay out the content themselves (e.g. sticky actions). */
		bare?: boolean;
		/** CSS selector of the element inside the sheet to focus when it opens (default: the dialog's own choice). */
		initialFocus?: string;
		/** Pinned below the scrolling body (the filter sheets' Limpiar / Ver N buttons, which size themselves). */
		footer?: Snippet;
		children: Snippet;
	} = $props();

	// Desktop: a side panel from the right, beside the screen; phones and tablets keep the bottom sheet.
	const desktop = new MediaQuery(DESKTOP_QUERY);
	const direction: 'right' | 'bottom' = $derived(desktop.current ? 'right' : 'bottom');
	const WIDTH = 'mx-auto w-full max-w-sheet lg:data-[vaul-drawer-direction=right]:max-w-sheet';
	const HEIGHT = {
		tall: 'data-[vaul-drawer-direction=bottom]:h-sheet-tall data-[vaul-drawer-direction=bottom]:max-h-none',
		auto: 'data-[vaul-drawer-direction=bottom]:max-h-sheet-auto'
	} as const;

	let drawerEl = $state<HTMLElement | null>(null);
	let wasOpen = false;
	// `onopen` and `onclosed` fire once per change, whoever made it (vaul's callbacks and onAnimationEnd only
	// run for changes it handles itself, not when the parent sets `open`). Reopening cancels `onclosed`.
	$effect(() => {
		if (open) {
			wasOpen = true;
			untrack(() => onopen?.());
			return;
		}
		if (!wasOpen) return;
		wasOpen = false;
		const timer = setTimeout(() => onclosed?.(), DRAWER_CLOSE_MS);
		return () => clearTimeout(timer);
	});

	// vaul's repositionInputs is off: on every keyboard resize it writes an inline height/bottom and, on close,
	// restores a stale height (our sheets hug their content), so the sheet jumped. Instead lift it by the
	// keyboard inset (iOS only: Android Chrome resizes the layout itself, interactive-widget=resizes-content in
	// app.html, so the inset stays 0 there). `translate`, not `transform` (vaul drags with transform), animated
	// with WAAPI because vaul writes an inline `transition` that would drop a CSS one.
	$effect(() => {
		const vv = window.visualViewport;
		const el = drawerEl;
		if (!open || !vv || !el) return;
		let inset = 0;
		const update = () => {
			const next = Math.round(Math.max(0, window.innerHeight - vv.height - vv.offsetTop));
			if (next === inset) return;
			const from = getComputedStyle(el).translate;
			inset = next;
			el.style.setProperty('--kb-inset', `${next}px`);
			el.style.translate = `0 ${-next}px`;
			if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
				el.animate([{ translate: from === 'none' ? '0 0' : from }, { translate: `0 ${-next}px` }], {
					duration: SHEET_KEYBOARD_MS,
					easing: getComputedStyle(el).getPropertyValue('--ease-drawer')
				});
		};
		update();
		vv.addEventListener('resize', update);
		vv.addEventListener('scroll', update);
		return () => {
			vv.removeEventListener('resize', update);
			vv.removeEventListener('scroll', update);
			el.style.removeProperty('--kb-inset');
			el.style.removeProperty('translate');
		};
	});

	/** Stops a close event while `blocked`, before vaul handles it: vaul undoes its page styles even if `open` stays true. */
	function intercept(e: Event) {
		if (e.defaultPrevented || !blocked()) return;
		e.preventDefault();
		onblocked?.();
	}

	/** End of a drag while `blocked`: puts the sheet back, so vaul reads no swipe and does not close it. */
	function release() {
		const el = drawerEl;
		// vaul's class for a drag under way: a pointer event while the sheet slides in or out is not one.
		if (!el?.classList.contains('vaul-dragging') || !blocked()) return;
		const from = getComputedStyle(el).transform;
		const { m41, m42 } = new DOMMatrix(from);
		const swiped = direction === 'right' ? m41 : m42;
		if (swiped <= 0) return;
		// No transition: vaul reads the computed position right after this. The way back is animated once it has.
		const rest = 'translate3d(0, 0, 0)';
		el.style.transition = 'none';
		el.style.transform = rest;
		if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
			queueMicrotask(() =>
				el.animate([{ transform: from }, { transform: rest }], {
					duration: SHEET_KEYBOARD_MS,
					easing: getComputedStyle(el).getPropertyValue('--ease-drawer')
				})
			);
		const overlay = el.previousElementSibling;
		if (overlay instanceof HTMLElement) overlay.style.opacity = '1';
		if (swiped > SWIPE_ASK_PX) onblocked?.();
	}

	/**
	 * A press while the sheet slides in (or out) is no swipe: on desktop vaul reads the slide's own offset as one and
	 * closes the sheet on a plain click. Its opt-out attribute, set for that press only.
	 */
	function press() {
		const sliding = drawerEl
			?.getAnimations()
			.some((a) => a instanceof CSSAnimation && a.playState === 'running');
		drawerEl?.toggleAttribute('data-vaul-no-drag', !!sliding);
	}

	// untrack: the effect must depend on `open` only, not on the counter it writes.
	$effect(() => {
		if (!open) return;
		untrack(() => drawers.open++);
		return () => untrack(() => drawers.open--);
	});
</script>

{#snippet content()}
	<!-- A tap on a toast (Deshacer) is not an outside tap: it must not close the sheet. -->
	<Drawer.Content
		class="{WIDTH} {HEIGHT[variant]}"
		bind:ref={drawerEl}
		onOpenAutoFocus={(e) => {
			if (!initialFocus) return;
			e.preventDefault();
			requestAnimationFrame(() =>
				drawerEl?.querySelector<HTMLElement>(initialFocus)?.focus({ preventScroll: true })
			);
		}}
		onInteractOutside={(e) => {
			if ((e.target as Element | null)?.closest?.('[data-sonner-toast]')) e.preventDefault();
			else intercept(e);
		}}
		onEscapeKeydown={intercept}
		onpointerdown={press}
		onpointerup={release}
		onpointerout={release}
		oncontextmenu={release}
	>
		<!-- The title centred between the X and an equal empty column (the ::before); a long one wraps. -->
		<header class="flex items-center px-4 py-3 before:size-control before:flex-none">
			<Drawer.Title
				class="min-w-0 flex-1 text-center text-lg leading-tight font-semibold text-balance wrap-anywhere"
			>
				{title}
			</Drawer.Title>
			<Drawer.Close>
				{#snippet child({ props })}
					<CircleButton
						{...props}
						onkeydown={undefined}
						onclick={(e: MouseEvent) => {
							intercept(e);
							if (!e.defaultPrevented) (props.onclick as (e: MouseEvent) => void)(e);
						}}
						icon="close"
						tone="ghost"
						label={es.ui.close}
					/>
				{/snippet}
			</Drawer.Close>
		</header>
		{#if bare}
			{@render children()}
		{:else}
			<div class={['min-h-0 overflow-y-auto px-4', footer ? 'pb-4' : 'pb-safe-bottom']}>
				{@render children()}
			</div>
		{/if}
		{#if footer}<div class="flex gap-3 bg-popover px-4 pt-3 pb-safe-bottom-sm">
				{@render footer()}
			</div>{/if}
	</Drawer.Content>
{/snippet}

<!-- Closes through the X button, the scrim, a swipe (down, or right on desktop) or Escape (all fire onclose). The content hugs its height (capped in Drawer.Content). -->
{#if nested}
	<DrawerPrimitive.NestedRoot
		bind:open
		{direction}
		repositionInputs={false}
		shouldScaleBackground={false}
		onOpenChange={(o) => !o && onclose?.()}
	>
		{@render content()}
	</DrawerPrimitive.NestedRoot>
{:else}
	<Drawer.Root
		bind:open
		{direction}
		repositionInputs={false}
		shouldScaleBackground={false}
		onClose={() => onclose?.()}
	>
		{@render content()}
	</Drawer.Root>
{/if}
