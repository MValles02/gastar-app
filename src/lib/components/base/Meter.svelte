<script lang="ts">
	import type { Tone } from '#lib/appearance.ts';

	/**
	 * Thin progress bar, or with `shape="ring"` a `--size-control` ring. With `label` it is announced
	 * as a meter; without, it is decoration.
	 */
	let {
		percent,
		tone,
		label,
		valueText,
		shape = 'bar'
	}: {
		percent: number;
		tone: Tone;
		label?: string;
		valueText?: string;
		shape?: 'bar' | 'ring';
	} = $props();

	const shown = $derived(Math.min(100, Math.max(0, percent)));
</script>

{#if shape === 'ring'}
	<svg
		class="meter-ring"
		data-tone={tone}
		viewBox="0 0 36 36"
		role={label ? 'meter' : undefined}
		aria-label={label}
		aria-valuemin={label ? 0 : undefined}
		aria-valuemax={label ? 100 : undefined}
		aria-valuenow={label ? shown : undefined}
		aria-valuetext={valueText}
		aria-hidden={label ? undefined : 'true'}
	>
		<circle class="track" cx="18" cy="18" r="15" fill="none" stroke-width="4" />
		<circle
			class="arc"
			cx="18"
			cy="18"
			r="15"
			fill="none"
			stroke-width="4"
			pathLength="100"
			stroke-dasharray="{shown} 100"
		/>
	</svg>
{:else}<meter
		class="meter"
		data-tone={tone}
		min="0"
		max="100"
		value={shown}
		aria-label={label}
		aria-valuetext={valueText}
		aria-hidden={label ? undefined : 'true'}
	></meter>{/if}

<style>
	.meter-ring {
		display: block;
		flex: none;
		width: var(--size-control);
		height: var(--size-control);
		transform: rotate(-90deg);
	}

	.meter-ring .track {
		stroke: var(--muted);
	}

	.meter-ring .arc {
		/* Lighter than the tone: the ring is a soft accent, not a status. */
		stroke: color-mix(in oklab, var(--tone) 55%, var(--on-primary));
	}

	.meter {
		display: block;
		appearance: none;
		-webkit-appearance: none;
		width: 100%;
		height: var(--size-meter);
		border: 0;
		background: var(--muted);
		border-radius: var(--radius-pill);
		overflow: hidden;
	}

	.meter::-webkit-meter-bar {
		height: var(--size-meter);
		border: 0;
		background: var(--muted);
		border-radius: var(--radius-pill);
	}

	.meter::-webkit-meter-optimum-value {
		background: var(--tone);
		border-radius: var(--radius-pill);
	}

	.meter::-moz-meter-bar {
		background: var(--tone);
		border-radius: var(--radius-pill);
	}
</style>
