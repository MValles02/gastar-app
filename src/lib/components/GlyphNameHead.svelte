<script lang="ts" generics="Key extends string">
	import { NAME_MAX_LENGTH } from '#lib/constants.ts';
	import type { SwatchKey } from '#lib/appearance.ts';
	import type { IconName } from '#lib/components/Icon.svelte';
	import { hydrated } from '#lib/hydrated.svelte.ts';
	import { es } from '#lib/copy/es.ts';
	import Field from '#lib/components/base/Field.svelte';
	import Row from '#lib/components/base/Row.svelte';
	import IconColorDrawer from './IconColorDrawer.svelte';

	/**
	 * The head of the new account / category form, two `<li>`s for the caller's `Group`: the "Ícono"
	 * row (with JS; shows the chosen icon) and the name row, with the hidden `icon` / `color` fields.
	 * The form shows its own errors under the group.
	 */
	let {
		name = $bindable(),
		icon = $bindable(),
		color = $bindable(),
		icons,
		invalid,
		describedby
	}: {
		name: string;
		icon: Key;
		color: SwatchKey;
		/** The icon set: ACCOUNT_ICONS or CATEGORY_ICONS. */
		icons: readonly { key: Key; label: string }[];
		invalid?: boolean;
		/** `id` of the error shown under the group. */
		describedby?: string;
	} = $props();

	const mounted = hydrated();
	let glyphOpen = $state(false);
</script>

{#if mounted.current}
	<li>
		<Row
			item={false}
			title={es.ui.iconColor.icon}
			glyph={{ icon: icon as IconName, tone: 'neutral' }}
			haspopup
			onclick={() => (glyphOpen = true)}
		/>
		<IconColorDrawer
			bind:open={glyphOpen}
			{icons}
			{icon}
			{color}
			onpick={(pick) => {
				icon = pick.icon;
				color = pick.color;
			}}
		/>
	</li>
{/if}
<li data-invalid={!!invalid || undefined}>
	<Field
		icon="pencil"
		id="name"
		name="name"
		label={es.ui.name}
		autocomplete="off"
		maxlength={NAME_MAX_LENGTH}
		{invalid}
		{describedby}
		bind:value={name}
	/>
	<input type="hidden" name="icon" value={icon} />
	<input type="hidden" name="color" value={color} />
</li>
