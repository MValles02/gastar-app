<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
</script>

<!--
	The pull-to-refresh indicator (`pullRefresh` in src/lib/pull-refresh.ts positions it below the
	header and sets its opacity, offset, `--pull` and `data-state`): an arrow that turns as the pull
	nears the threshold, primary once armed, then a spinner while the data reloads. Decorative; the
	status line announces the refresh.
-->
<div class="pull-indicator" data-pull-indicator data-state="idle" aria-hidden="true">
	<span class="arrow"><Icon name="arrow-down" size="sm" /></span>
	<span class="spinner"><Icon name="loader" size="sm" /></span>
</div>
<!-- A live region without role="status": it is always mounted, and screens keep their own status lines. -->
<p class="sr-only" aria-live="polite" aria-atomic="true" data-pull-status></p>

<style>
	.pull-indicator {
		position: fixed;
		top: 0;
		left: 50%;
		z-index: 8;
		width: 2rem;
		height: 2rem;
		margin-left: -1rem;
		display: grid;
		place-items: center;
		border: 1px solid var(--color-border);
		border-radius: var(--radius-pill);
		background: var(--color-card);
		color: var(--color-muted-foreground);
		opacity: 0;
		pointer-events: none;
		transition: color var(--dur-fast) var(--ease-out);
	}

	.pull-indicator > span {
		grid-area: 1 / 1;
		display: grid;
	}

	.spinner,
	.pull-indicator:global([data-state='refreshing']) .arrow {
		opacity: 0;
	}

	.pull-indicator:global([data-state='refreshing']) .spinner {
		opacity: 1;
	}

	.pull-indicator:global([data-state='armed']),
	.pull-indicator:global([data-state='refreshing']) {
		color: var(--color-primary);
	}

	@media (prefers-reduced-motion: no-preference) {
		.pull-indicator:global([data-state='pulling']) .arrow,
		.pull-indicator:global([data-state='armed']) .arrow {
			transform: rotate(calc(var(--pull, 0) * 180deg));
		}

		.pull-indicator:global([data-state='refreshing']) .spinner {
			animation: pull-spin 0.8s linear infinite;
		}
	}

	@keyframes pull-spin {
		to {
			transform: rotate(360deg);
		}
	}
</style>
