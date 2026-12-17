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

<div class="h-meter w-full overflow-hidden rounded-full bg-muted" aria-hidden="true">
	<svg class="block size-full" viewBox="0 0 100 1" preserveAspectRatio="none">
		{#each rects as r, i (i)}
			<rect class="fill-(--tone) tone-{r.tone}" x={r.x} y="0" width={r.width} height="1" />
		{/each}
	</svg>
</div>
