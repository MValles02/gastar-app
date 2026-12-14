<script lang="ts" generics="Key extends string">
	import type { ComponentProps } from 'svelte';
	import { SWATCHES, type SwatchKey } from '#lib/appearance.ts';
	import Sheet from '#lib/components/base/Sheet.svelte';
	import Button from '#lib/components/base/Button.svelte';
	import { es } from '#lib/copy/es.ts';
	import Icon from './Icon.svelte';
	import Glyph from '#lib/components/base/Glyph.svelte';
	import { Label } from '#lib/components/ui/label/index.js';
	import * as RadioGroup from '#lib/components/ui/radio-group/index.js';

	/**
	 * "Ícono y color": a drawer stacked over the one that opened it. The choice is staged here (live
	 * preview) and handed to `onpick` by Listo; Cancelar, the scrim or Escape discard it. The caller
	 * decides what a pick means (the account and category forms keep it as form state).
	 */
	let {
		open = $bindable(false),
		icons,
		icon,
		color,
		onpick
	}: {
		open?: boolean;
		/** The icon set: ACCOUNT_ICONS or CATEGORY_ICONS. */
		icons: readonly { key: Key; label: string }[];
		/** Current choice, staged again every time the drawer opens. */
		icon: Key;
		color: SwatchKey;
		onpick: (pick: { icon: Key; color: SwatchKey }) => void;
	} = $props();

	let stagedIcon = $state<Key>('' as Key);
	let stagedColor = $state<SwatchKey>('green');

	$effect(() => {
		if (!open) return;
		stagedIcon = icon;
		stagedColor = color;
	});

	const glyph = (key: Key) => key as ComponentProps<typeof Icon>['name'];

	function done() {
		onpick({ icon: stagedIcon, color: stagedColor });
		open = false;
	}
</script>

<Sheet title={es.ui.iconColor.title} bind:open>
	<div class="flex flex-col gap-4">
		<div class="flex justify-center">
			<Glyph icon={glyph(stagedIcon)} tone={stagedColor} size="hero" />
		</div>

		<RadioGroup.Root
			bind:value={stagedIcon}
			aria-label={es.ui.iconColor.icon}
			class="grid grid-cols-6 gap-y-1"
		>
			{#each icons as option (option.key)}
				<Label class="relative flex cursor-pointer justify-center py-1">
					<RadioGroup.Item
						value={option.key}
						aria-label={option.label}
						class="peer absolute inset-0 size-full rounded-full border-0 opacity-0"
					/>
					<span
						class="peer-focus-visible:outline-ring peer-data-[state=checked]:ring-foreground peer-data-[state=checked]:ring-offset-background rounded-full peer-data-[state=checked]:ring-2 peer-data-[state=checked]:ring-offset-2 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4"
					>
						<Glyph icon={glyph(option.key)} tone={stagedColor} />
					</span>
				</Label>
			{/each}
		</RadioGroup.Root>

		<!-- 8 per row; each cell is 44px tall (36px circle + padding) so the hit area stays a touch target. -->
		<RadioGroup.Root
			bind:value={stagedColor}
			aria-label={es.ui.iconColor.color}
			class="grid w-full grid-cols-8 gap-x-2 gap-y-0.5 p-1"
		>
			{#each SWATCHES as option (option.key)}
				<Label class="group relative flex cursor-pointer justify-center py-1">
					<RadioGroup.Item
						value={option.key}
						aria-label={option.label}
						class="peer absolute inset-0 size-full rounded-full border-0 opacity-0"
					/>
					<span
						class="block aspect-square w-full max-w-lead rounded-full bg-(--tone) tone-{option.key} peer-focus-visible:outline-2 peer-focus-visible:outline-offset-6 peer-focus-visible:outline-ring peer-data-[state=checked]:ring-2 peer-data-[state=checked]:ring-(--tone) peer-data-[state=checked]:ring-offset-2 peer-data-[state=checked]:ring-offset-card"
					></span>
				</Label>
			{/each}
		</RadioGroup.Root>

		<div class="flex gap-3">
			<Button variant="outline" class="min-w-0 flex-1" onclick={() => (open = false)}>
				{es.ui.cancel}
			</Button>
			<Button class="min-w-0 flex-1" onclick={done}>{es.ui.done}</Button>
		</div>
	</div>
</Sheet>
