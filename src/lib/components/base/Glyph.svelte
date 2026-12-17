<script module lang="ts">
	import type { Tone } from '#lib/appearance.ts';
	import type { IconName } from '#lib/components/Icon.svelte';

	type Look = { icon: string | null; color: string | null };

	/** What a glyph shows: a category's look (null: unknown), an account's look, or a plain icon. */
	export type GlyphSpec =
		| { category: Look | null; account?: never; icon?: never; tone?: never; dashed?: never }
		| { account: Look; category?: never; icon?: never; tone?: never; dashed?: never }
		| {
				/** `dashed`: an empty slot (a "Nueva …" row), not an item. */
				icon: IconName;
				tone?: Tone | 'transfer';
				dashed?: boolean;
				category?: never;
				account?: never;
		  };

	export type GlyphProps = GlyphSpec & { size?: 'chip' | 'lead' | 'hero' };
</script>

<script lang="ts">
	import { accountLook, categoryLook, toneOf } from '#lib/appearance.ts';
	import Icon from '#lib/components/Icon.svelte';
	import { es } from '#lib/copy/es.ts';

	/** The round tinted badge of a category, an account or an action. Decorative: the row's text names it. */
	let {
		category,
		account,
		icon,
		tone = 'neutral',
		dashed = false,
		size = 'lead'
	}: GlyphProps = $props();

	// A category with no look at all is unknown: neutral question mark, never an initial.
	const look = $derived.by(() => {
		if (account) return { name: accountLook(account).icon, tone: toneOf(account.color) };
		if (category === null) return { name: null, tone: 'muted' as const };
		if (category) return { name: categoryLook(category).icon, tone: toneOf(category.color) };
		return { name: icon ?? null, tone };
	});

	// The size, its icon's size, and the font size of the unknown mark (0.45 of the glyph).
	const SIZE = {
		chip: 'size-glyph-chip text-glyph-chip [&_svg]:size-glyph-icon-chip',
		lead: 'size-lead text-glyph-lead [&_svg]:size-icon-sm',
		hero: 'size-hero text-glyph-hero [&_svg]:size-glyph-icon-hero'
	};
</script>

<span
	class={[
		'inline-flex flex-none items-center justify-center rounded-full text-(--tone) [&_svg]:flex-none',
		dashed
			? 'bg-transparent outline-1 -outline-offset-1 outline-input outline-dashed'
			: 'bg-(--tone)/20',
		`tone-${look.tone}`,
		SIZE[size]
	]}
	aria-hidden="true"
>
	{#if look.name}<Icon name={look.name} size="sm" />{:else}<span class="leading-none font-semibold">
			{es.ui.unknownCategory}
		</span>{/if}
</span>
