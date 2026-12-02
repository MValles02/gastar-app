<script lang="ts">
	import '@fontsource-variable/geist-mono';
	import '../app.css';
	import { onMount } from 'svelte';
	import { afterNavigate, onNavigate } from '$app/navigation';
	import { track, transitionOf } from '#lib/nav-stack.svelte.ts';
	import { pressFeedback } from '#lib/press.ts';
	import favicon from '#lib/assets/favicon.svg';
	import NavProgress from '#lib/components/NavProgress.svelte';
	import Toasts from '#lib/components/Toasts.svelte';

	let { children } = $props();

	// Hydration marker: the root layout mounts after every child, so the page is interactive once it is
	// set. E2E waits for it (`waitForHydration` in e2e/helpers.ts) before using a JS-only control.
	onMount(() => {
		document.documentElement.dataset.hydrated = '';
	});

	// Pressed rows on touch. Its document touch listeners also make iOS Safari apply :active
	// (buttons, tab bar), which it only does when the page listens to touches.
	onMount(() => pressFeedback(document));

	// Mirrors the history stack so back/close/save can pop instead of pushing the parent again.
	afterNavigate(track);

	// The last popstate was already animated by the browser (iOS swipe-back): don't animate it twice.
	let uaAnimatedPop = false;
	const onpopstate = (e: PopStateEvent) =>
		(uaAnimatedPop =
			(e as PopStateEvent & { hasUAVisualTransition?: boolean }).hasUAVisualTransition === true);

	// Page transitions (View Transitions API): the direction goes on <html> for the CSS in app.css,
	// which turns every kind into a short crossfade under reduced motion.
	onNavigate((nav) => {
		// A shallow goto (drawer open) is no page change; closing the drawer (shallow popstate) fires no
		// hook as long as `page.url` matches the address bar, which `stripFlags` guarantees.
		if (nav.shallow && nav.type === 'goto') return;
		const kind = transitionOf(nav);
		if (!kind || !document.startViewTransition || (nav.type === 'popstate' && uaAnimatedPop))
			return;
		document.documentElement.dataset.navTransition = kind;
		return new Promise<void>((resolve) => {
			document.startViewTransition(async () => {
				resolve();
				await nav.complete.catch(() => {});
			});
		});
	});
</script>

<svelte:window {onpopstate} />

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<NavProgress />

{@render children()}

<Toasts />
