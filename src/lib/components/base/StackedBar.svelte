<script lang="ts">
	import type { Tone } from '#lib/appearance.ts';

	/**
	 * One bar split into coloured segments (share 0..1 each, in order); what is left of the bar is
	 * drawn muted. Decoration: the figures it summarises are listed next to it.
	 */
	let { segments }: { segments: { share: number; tone: Tone }[] } = $props();

	// Segment geometry in a 0..100 box, a thin gap between neighbours.
	const GAP = 0.6;
	const rects = $derived.by(() => {
		let at = 0;
		return segments.map((s) => {
			const w = s.share * 100;
			const rect = { x: at, width: Math.max(0, w - GAP), tone: s.tone };
			at += w;
			return rect;
		});
	});
</script>

<div class="bar" aria-hidden="true">
	<svg viewBox="0 0 100 1" preserveAspectRatio="none">
		{#each rects as r, i (i)}
			<rect class="stack-seg" data-tone={r.tone} x={r.x} y="0" width={r.width} height="1" />
		{/each}
	</svg>
</div>

<style>
	.bar {
		width: 100%;
		height: var(--size-meter);
		border-radius: var(--radius-pill);
		background: var(--muted);
		overflow: hidden;
	}

	svg {
		display: block;
		width: 100%;
		height: 100%;
	}

	.stack-seg {
		fill: var(--tone);
	}
</style>
