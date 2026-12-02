<script lang="ts">
	import type { Snippet } from 'svelte';
	import * as UiCard from '#lib/components/ui/card/index.js';

	/**
	 * A plain surface card around content that is not a list of rows (use `Group` for rows): the
	 * shadcn card with no gap between children. `pad` is its vertical padding: `sm` (0.5rem) or none.
	 */
	let { pad = 'none', children }: { pad?: 'sm' | 'none'; children: Snippet } = $props();
</script>

<UiCard.Root class={pad === 'sm' ? 'gap-0 py-2' : 'gap-0 py-0'}>{@render children()}</UiCard.Root>
