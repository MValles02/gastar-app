<script lang="ts">
	import { navigating } from '$app/state';
	import { NAV_PROGRESS_DELAY_MS } from '#lib/constants.ts';
	import { es } from '#lib/copy/es.ts';

	let visible = $state(false);

	$effect(() => {
		if (!navigating.to) {
			visible = false;
			return;
		}
		const timer = setTimeout(() => (visible = true), NAV_PROGRESS_DELAY_MS);
		return () => clearTimeout(timer);
	});
</script>

<!--
	Thin indeterminate bar at the top while a navigation's data loads for more than 150ms. It is gone
	before the page transition starts (onNavigate runs after the load). Reduced motion shows it still.
-->
{#if visible}
	<div
		class="pointer-events-none fixed inset-x-0 top-notch z-100 h-0.75 overflow-hidden"
		role="progressbar"
		aria-label={es.ui.loading}
	>
		<span
			class="block h-full w-2/5 rounded-full bg-primary motion-safe:animate-nav-progress motion-reduce:w-full"
		></span>
	</div>
{/if}
