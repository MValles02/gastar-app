<script lang="ts">
	import { page } from '$app/state';
	import { es } from '#lib/copy/es.ts';
	import { drawers } from '#lib/drawer-open.svelte.ts';
	import { FORM_ROUTES, TAB_ROUTES } from '#lib/form-routes.ts';
	import { Toaster } from '#lib/components/ui/sonner/index.js';

	// Toasts sit above the floating tab bar only on tab routes; form routes have a sticky submit bar
	// plus Cancelar at the bottom, so they show below the compact header instead.
	// While a bottom drawer is open they also go to the top (the drawer's actions sit at the bottom).
	const onTop = $derived(FORM_ROUTES.has(page.route.id ?? '') || drawers.open > 0);
	const toastOffset = $derived(
		onTop
			? { top: 'calc(4.5rem + env(safe-area-inset-top))' }
			: TAB_ROUTES.has(page.route.id ?? '')
				? { bottom: 'var(--tabbar-clearance)' }
				: { bottom: 'calc(var(--space-5) + env(safe-area-inset-bottom))' }
	);
</script>

<!-- The app's toast region (svelte-sonner), placed per route. -->
<Toaster
	position={onTop ? 'top-center' : 'bottom-center'}
	duration={4000}
	containerAriaLabel={es.ui.toasts}
	offset={toastOffset}
	mobileOffset={toastOffset}
/>

<style>
	/* The modal drawer turns the page behind it pointer-events: none, toasts included: keep Deshacer clickable. */
	:global([data-sonner-toast]) {
		pointer-events: auto;
	}
</style>
