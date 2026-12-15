<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon, { type IconName } from '#lib/components/Icon.svelte';

	/** Centred empty message: a muted icon in a circle, one line of text, then an optional action (a button or link). */
	let {
		icon,
		text,
		action
	}: {
		icon: IconName;
		text: string;
		action?: Snippet;
	} = $props();
</script>

<div class="flex flex-col items-center gap-3 px-4 py-12 text-center text-balance">
	<span
		class="flex size-hero items-center justify-center rounded-full bg-muted text-muted-foreground"
	>
		<Icon name={icon} size="lg" />
	</span>
	<p class="max-w-md font-size-sm text-muted-foreground">{text}</p>
	{#if action}<div class="flex flex-wrap justify-center gap-2">{@render action()}</div>{/if}
</div>
