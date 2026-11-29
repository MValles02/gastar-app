<script lang="ts">
	import type { Tone } from '#lib/appearance.ts';
	import { cssVars } from '#lib/css-vars.ts';

	/**
	 * One bar split into coloured segments (`share` 0..1 each, in order); what is left of the bar is
	 * drawn muted. Decoration: the figures it summarises are listed next to it.
	 */
	let { segments }: { segments: { share: number; tone: Tone }[] } = $props();
</script>

<div class="bar" aria-hidden="true">
	{#each segments as s, i (i)}
		<span class="seg" data-tone={s.tone} {@attach cssVars({ '--share': String(s.share) })}></span>
	{/each}
</div>

<style>
	.bar {
		display: flex;
		gap: var(--space-1);
		width: 100%;
		height: var(--size-meter);
		border-radius: var(--radius-pill);
		background: var(--muted);
		overflow: hidden;
	}

	.seg {
		flex: 0 1 calc(var(--share) * 100%);
		min-width: 0;
		background: var(--tone);
	}
</style>
