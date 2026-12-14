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
		class="block size-control flex-none -rotate-90 tone-{tone}"
		viewBox="0 0 36 36"
		role={label ? 'meter' : undefined}
		aria-label={label}
		aria-valuemin={label ? 0 : undefined}
		aria-valuemax={label ? 100 : undefined}
		aria-valuenow={label ? shown : undefined}
		aria-valuetext={valueText}
		aria-hidden={label ? undefined : 'true'}
	>
		<circle class="stroke-muted" cx="18" cy="18" r="15" fill="none" stroke-width="4" />
		<circle
			class="stroke-tone-soft"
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
		class="block h-meter w-full appearance-none overflow-hidden rounded-full border-0 bg-muted tone-{tone} [&::-moz-meter-bar]:rounded-full [&::-moz-meter-bar]:bg-(--tone) [&::-webkit-meter-bar]:h-meter [&::-webkit-meter-bar]:rounded-full [&::-webkit-meter-bar]:border-0 [&::-webkit-meter-bar]:bg-muted [&::-webkit-meter-bar]:bg-none [&::-webkit-meter-optimum-value]:rounded-full [&::-webkit-meter-optimum-value]:bg-(--tone) [&::-webkit-meter-optimum-value]:bg-none"
		min="0"
		max="100"
		value={shown}
		aria-label={label}
		aria-valuetext={valueText}
		aria-hidden={label ? undefined : 'true'}
	></meter>{/if}
