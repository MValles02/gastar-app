<script lang="ts">
	/**
	 * One income or outcome bar of the 6-month chart. Its height comes from the `--h` CSS prop
	 * (`<MonthBar --h="40%" />`), so it renders correct before hydration.
	 */
	let { kind }: { kind: 'in' | 'out' } = $props();
</script>

<span class="slot"><span class="bar {kind}"></span></span>

<style>
	/* Each bar is full height, slid down inside its clipping slot (at least 2px shows): the height
	   changes as a transform, and the rounded top keeps its shape. */
	.slot {
		display: block;
		width: 10px;
		height: 100%;
		overflow: hidden;
		border-radius: 4px 4px 1px 1px;
	}

	.bar {
		display: block;
		height: 100%;
		border-radius: 4px 4px 1px 1px;
		transform: translateY(min(calc(100% - var(--h)), calc(100% - 2px)));
	}

	@media (prefers-reduced-motion: no-preference) {
		.bar {
			transition: transform var(--dur-slow) var(--ease-out);
		}
	}

	.in {
		background: var(--color-positive);
	}

	.out {
		background: var(--color-destructive);
	}
</style>
