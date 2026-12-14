<script lang="ts">
	import { tick } from 'svelte';
	import * as RadioGroup from '#lib/components/ui/radio-group/index.js';
	import { cssVars } from '#lib/css-vars.ts';

	/**
	 * Radio group drawn as a segmented switch: one pill per option (no track) and a white thumb
	 * sliding behind the checked one. `fit`: size each option to its text instead of sharing the width equally.
	 */
	let {
		name,
		options,
		value = $bindable(),
		labelledby,
		onchange,
		disabled = false,
		fit = false
	}: {
		name: string;
		options: { value: string; label: string; disabled?: boolean }[];
		value: string;
		labelledby?: string;
		onchange?: () => void;
		disabled?: boolean;
		fit?: boolean;
	} = $props();

	// The sliding thumb behind the checked option. Until it is measured (server render, before
	// hydration) the checked option paints its own background instead.
	let root = $state<HTMLElement | null>(null);
	let thumb = $state<{ x: number; w: number } | null>(null);
	let sliding = $state(false);

	function measure() {
		const i = options.findIndex((o) => o.value === value);
		const el = root?.querySelectorAll<HTMLElement>(':scope > label')[i];
		thumb = el ? { x: el.offsetLeft, w: el.offsetWidth } : null;
	}

	$effect(() => {
		void value;
		void options;
		measure();
	});

	$effect(() => {
		if (!root) return;
		const ro = new ResizeObserver(measure);
		ro.observe(root);
		// Placed without motion first; only later changes slide.
		const raf = requestAnimationFrame(() => (sliding = true));
		return () => {
			ro.disconnect();
			cancelAnimationFrame(raf);
		};
	});
</script>

<RadioGroup.Root
	bind:ref={root}
	{name}
	{disabled}
	bind:value
	aria-labelledby={labelledby}
	onValueChange={() => tick().then(() => onchange?.())}
	class="relative flex w-auto max-w-full min-w-0 gap-1 rounded-full bg-transparent"
>
	{#if thumb}
		<span
			class={[
				'pointer-events-none absolute inset-y-0 left-0 w-(--thumb-w) translate-x-(--thumb-x) rounded-full border border-border bg-segmented-active shadow-card',
				sliding &&
					'motion-safe:transition-transform motion-safe:duration-(--dur-base) motion-safe:ease-drawer'
			]}
			aria-hidden="true"
			{@attach cssVars({ '--thumb-x': `${thumb.x}px`, '--thumb-w': `${thumb.w}px` })}
		></span>
	{/if}
	<!-- Each option is --spacing-lead tall; its invisible radio's ::after overhangs 0.25rem up and down
	     (not sideways, into the next option) so the hit area is 44px tall, and min-w-control keeps it
	     44px wide, without changing the visual layout. -->
	{#each options as option (option.value)}
		<label
			class={[
				'relative flex min-h-lead min-w-control grow basis-auto cursor-pointer flex-row items-center justify-center rounded-full text-center text-sm leading-none font-medium whitespace-nowrap text-muted-foreground select-none has-disabled:cursor-not-allowed has-disabled:opacity-50 has-focus-visible:ring-3 has-focus-visible:ring-ring/50 has-data-[state=checked]:text-segmented-active-foreground',
				fit ? 'px-2' : 'shrink-0 px-1',
				!thumb &&
					'has-data-[state=checked]:border has-data-[state=checked]:border-border has-data-[state=checked]:bg-segmented-active has-data-[state=checked]:shadow-card'
			]}
		>
			<RadioGroup.Item
				value={option.value}
				disabled={option.disabled}
				class="absolute inset-0 size-full rounded-full border-0 bg-transparent opacity-0 after:inset-x-0 after:-inset-y-1"
			/>
			{option.label}
		</label>
	{/each}
</RadioGroup.Root>
