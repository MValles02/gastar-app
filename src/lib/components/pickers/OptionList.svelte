<script lang="ts" generics="T">
	import type { Snippet } from 'svelte';
	import type { GlyphSpec } from '#lib/components/base/Glyph.svelte';
	import Group from '#lib/components/base/Group.svelte';
	import Row from '#lib/components/base/Row.svelte';
	import SectionLabel from '#lib/components/base/SectionLabel.svelte';
	import Icon from '#lib/components/Icon.svelte';

	/**
	 * The option rows of every picker sheet: cards of `Row`s, one per `group` (labelled; runs of
	 * equal labels), then a "Nueva …" row when `create` is set. A picked row shows a check at its far
	 * right (the column is kept on every row, so values line up). Several can be picked when the
	 * caller's `on` says so (MultiPicker).
	 */
	let {
		items,
		key,
		title,
		on,
		onpick,
		glyph,
		description,
		disabled,
		meta,
		value,
		end,
		chevron,
		group,
		create,
		arrowKeys = false
	}: {
		items: T[];
		key: (item: T) => string;
		title: (item: T) => string;
		on: (item: T) => boolean;
		onpick: (item: T) => void;
		glyph?: (item: T) => GlyphSpec;
		description?: (item: T) => string | undefined;
		/** Rows that can't be picked (shown dimmed). */
		disabled?: (item: T) => boolean;
		/** Muted text at the row's end. */
		meta?: (item: T) => string | undefined;
		value?: (item: T) => string;
		/** The row's value, before the check (an account's balance). */
		end?: Snippet<[T]>;
		/** Rows that open more choices instead of picking (`›`, no check). */
		chevron?: (item: T) => boolean;
		/** The label of the section an item is listed under. */
		group?: (item: T) => string;
		/** A last "Nueva …" row (create in place). */
		create?: { label: string; onclick: () => void };
		/** Arrow/Home/End move focus between the rows (wraps at the ends). */
		arrowKeys?: boolean;
	} = $props();

	let ref: HTMLElement | null = $state(null);

	const sections = $derived(
		items.reduce<{ label: string; items: T[] }[]>((all, item) => {
			const label = group?.(item) ?? '';
			const last = all.at(-1);
			if (last && last.label === label) last.items.push(item);
			else all.push({ label, items: [item] });
			return all;
		}, [])
	);

	/** The row buttons, in `items` order: the one hook both arrow keys and `focusPicked` use. */
	const rowButtons = () => [...(ref?.querySelectorAll<HTMLElement>('[data-option-row]') ?? [])];

	/** Focuses the picked row, else the first one (a picker drawer calls this once it opens). */
	export function focusPicked() {
		const rows = rowButtons();
		(rows[items.findIndex(on)] ?? rows[0])?.focus();
	}

	function navigate(e: KeyboardEvent) {
		const keys = ['ArrowDown', 'ArrowUp', 'Home', 'End'];
		if (!keys.includes(e.key)) return;
		const rows = rowButtons();
		if (rows.length === 0) return;
		e.preventDefault();
		const i = rows.indexOf(document.activeElement as HTMLElement);
		const next =
			e.key === 'Home'
				? 0
				: e.key === 'End'
					? rows.length - 1
					: (i + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length;
		rows[next].focus();
	}
</script>

<div class="options" bind:this={ref}>
	{#each sections as section, i (i)}
		<section>
			{#if section.label}<SectionLabel text={section.label} as="h3" />{/if}
			<Group>
				{#each section.items as item (key(item))}
					{@const picked = on(item)}
					{@const more = chevron?.(item) ?? false}
					{@const metaText = meta?.(item)}
					<Row
						title={title(item)}
						subtitle={description?.(item)}
						glyph={glyph?.(item)}
						onclick={() => onpick(item)}
						chevron={more}
						disabled={disabled?.(item)}
						aria-pressed={more ? undefined : picked}
						data-option-row
						data-value={value?.(item)}
						onkeydown={arrowKeys ? navigate : undefined}
					>
						{#snippet trailing()}
							<span class="end">
								{#if metaText}<span class="meta">{metaText}</span>{/if}
								{@render end?.(item)}
								{#if !more}<span class="check" class:on={picked}>
										<Icon name="check" size="md" />
									</span>{/if}
							</span>
						{/snippet}
					</Row>
				{/each}
			</Group>
		</section>
	{/each}
	{#if create}
		<Group>
			<Row
				class="create"
				title={create.label}
				glyph={{ icon: 'plus' }}
				chevron={false}
				onclick={create.onclick}
			/>
		</Group>
	{/if}
</div>

<style>
	.options {
		display: flex;
		flex-direction: column;
		gap: var(--space-4);
	}

	.end {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		gap: var(--space-3);
	}

	.meta {
		color: var(--color-muted-foreground);
		font-size: var(--text-sm);
		font-weight: 400;
	}

	.check {
		display: flex;
		color: var(--color-primary);
		visibility: hidden;
	}

	.check.on {
		visibility: visible;
	}

	/* The dashed plus glyph: an empty slot, not an option. */
	.options :global(.create .glyph) {
		background: transparent;
		outline: 1px dashed var(--color-input);
		outline-offset: -1px;
	}
</style>
