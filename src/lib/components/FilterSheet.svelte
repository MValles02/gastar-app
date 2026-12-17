<script lang="ts">
	import type { Snippet } from 'svelte';
	import { es } from '#lib/copy/es.ts';
	import Sheet from '#lib/components/base/Sheet.svelte';
	import Button from '#lib/components/base/Button.svelte';

	/**
	 * The Filtros sheet of the lists: staged controls (`onopen` re-seeds them from the applied
	 * filters), Limpiar, and "Ver N {noun}", which closes it and calls `onapply`.
	 */
	let {
		open = $bindable(false),
		count,
		noun,
		onopen,
		onclear,
		onapply,
		children
	}: {
		open?: boolean;
		/** Rows the staged filters show; null while unknown. */
		count: number | null;
		/** Singular and plural, for "Ver N …". */
		noun: readonly [string, string];
		onopen: () => void;
		onclear: () => void;
		onapply: () => void;
		children: Snippet;
	} = $props();
</script>

{#snippet footer()}
	<Button variant="outline" class="min-w-0 flex-1" onclick={onclear}>{es.ui.clear}</Button>
	<Button
		class="min-w-0 flex-2"
		onclick={() => {
			open = false;
			onapply();
		}}
	>
		{es.ui.showResults(count, noun)}
	</Button>
{/snippet}

<Sheet title={es.ui.filters} bind:open {onopen} {footer}>
	<div class="flex flex-col gap-4">{@render children()}</div>
</Sheet>
