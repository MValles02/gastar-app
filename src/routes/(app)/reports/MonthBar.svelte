<script lang="ts">
	/**
	 * One income or outcome bar of the 6-month chart. Its height comes from the `--h` CSS prop
	 * (`<MonthBar --h="40%" />`), so it renders correct before hydration.
	 */
	let { kind }: { kind: 'in' | 'out' } = $props();
</script>

<!-- Each bar is full height, slid down inside its clipping slot: the height changes as a transform, and
     the rounded top keeps its shape. -->
<span class="block h-full w-2.5 overflow-hidden rounded-bar">
	<span
		class={[
			'block h-full rounded-bar bar-height motion-safe:transition-transform motion-safe:duration-(--dur-slow) motion-safe:ease-out',
			kind === 'in' ? 'bg-positive' : 'bg-destructive'
		]}
	></span>
</span>
