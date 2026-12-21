<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { es } from '#lib/copy/es.ts';

	/** Search capsule (--size-control tall) with a leading magnifier; `onPrimary` gives it no edge on a primary band. */
	let {
		name = 'q',
		value = '',
		label = es.ui.search,
		placeholder = es.ui.search,
		oninput,
		onPrimary = false
	}: {
		name?: string;
		value?: string;
		label?: string;
		placeholder?: string;
		oninput?: (e: Event) => void;
		onPrimary?: boolean;
	} = $props();
</script>

<label
	class={[
		'flex h-control min-w-0 flex-1 flex-row items-center gap-2 rounded-full border bg-card px-3 font-size-base text-muted-foreground focus-within:border-ring focus-within:ring-3',
		onPrimary
			? 'border-transparent focus-within:ring-primary-foreground'
			: 'border-border focus-within:ring-ring/50'
	]}
>
	<Icon name="search" size="sm" />
	<input
		type="search"
		class="h-full min-w-0 flex-1 border-0 bg-transparent p-0 font-size-input text-foreground outline-none placeholder:text-muted-foreground"
		{name}
		{value}
		{placeholder}
		aria-label={label}
		{oninput}
	/>
</label>
