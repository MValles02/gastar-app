<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
</script>

<!--
	The pull-to-refresh indicator (`pullRefresh` in src/lib/pull-refresh.ts positions it below the
	header and sets its opacity, offset, `--pull-angle` and `data-state`): an arrow that turns as the pull
	nears the threshold, primary once armed, then a spinner while the data reloads. Decorative; the
	status line announces the refresh.
-->
<div
	class="group pointer-events-none fixed top-0 left-1/2 z-8 -ml-4 grid size-8 place-items-center rounded-full border border-border bg-card text-muted-foreground opacity-0 transition-colors duration-(--dur-fast) ease-out data-[state=armed]:text-primary data-[state=refreshing]:text-primary"
	data-pull-indicator
	data-state="idle"
	aria-hidden="true"
>
	<span
		class="col-start-1 row-start-1 grid group-data-[state=refreshing]:opacity-0 motion-safe:group-data-[state=armed]:rotate-(--pull-angle) motion-safe:group-data-[state=pulling]:rotate-(--pull-angle)"
	>
		<Icon name="arrow-down" size="sm" />
	</span>
	<span
		class="col-start-1 row-start-1 grid opacity-0 group-data-[state=refreshing]:opacity-100 motion-safe:group-data-[state=refreshing]:animate-pull-spin"
	>
		<Icon name="loader" size="sm" />
	</span>
</div>
<!-- A live region without role="status": it is always mounted, and screens keep their own status lines. -->
<p class="sr-only" aria-live="polite" aria-atomic="true" data-pull-status></p>
