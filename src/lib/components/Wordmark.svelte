<script lang="ts">
	import { es } from '#lib/copy/es.ts';
</script>

<span class="wordmark">
	<svg viewBox="0 0 28 28" aria-hidden="true">
		<rect class="tile" width="28" height="28" rx="8" />
		<path class="bars" d="M8 10.5h8M8 17h12" />
	</svg>
	<span class="text">{es.ui.appName}</span>
</span>

<style>
	.wordmark {
		display: inline-flex;
		align-items: center;
		gap: var(--space-2);
	}

	svg {
		width: var(--spacing-control);
		height: var(--spacing-control);
	}

	.tile {
		fill: var(--color-primary);
	}

	.bars {
		stroke: var(--color-primary-foreground);
		stroke-width: 2.25;
		stroke-linecap: round;
		fill: none;
	}

	.text {
		font-family: var(--font-body);
		font-size: var(--text-page);
		font-weight: 700;
		line-height: 1;
		color: var(--color-foreground);
	}
</style>
