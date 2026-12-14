<script lang="ts">
	import '@fontsource-variable/geist-mono';
	import '../app.css';
	import { onMount } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import { track } from '#lib/nav-stack.svelte.ts';
	import favicon from '#lib/assets/favicon.svg';
	import NavProgress from '#lib/components/NavProgress.svelte';
	import Toasts from '#lib/components/Toasts.svelte';

	let { children } = $props();

	// Hydration marker: the root layout mounts after every child, so the page is interactive once it is
	// set. E2E waits for it (`waitForHydration` in e2e/helpers.ts) before using a JS-only control.
	onMount(() => {
		document.documentElement.dataset.hydrated = '';
	});

	// Mirrors the history stack so back/Cancelar/save can pop instead of pushing the parent again.
	afterNavigate(track);
</script>

<!-- A no-op touch listener: iOS Safari applies :active (pressed rows, buttons) only when the page listens to touches. -->
<svelte:document ontouchstart={() => {}} />

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<NavProgress />

{@render children()}

<Toasts />
