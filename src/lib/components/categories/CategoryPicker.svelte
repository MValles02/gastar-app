<script lang="ts">
	import { tick } from 'svelte';
	import { toneOf, type SwatchKey } from '#lib/appearance.ts';
	import Glyph from '#lib/components/base/Glyph.svelte';
	import Group from '#lib/components/base/Group.svelte';
	import Row from '#lib/components/base/Row.svelte';
	import SearchField from '#lib/components/base/SearchField.svelte';
	import SectionLabel from '#lib/components/base/SectionLabel.svelte';
	import Sheet from '#lib/components/base/Sheet.svelte';
	import Icon, { type IconName } from '#lib/components/Icon.svelte';
	import { es } from '#lib/copy/es.ts';
	import { hydrated } from '#lib/hydrated.svelte.ts';

	type Item = {
		id: string;
		name: string;
		icon: IconName;
		color: SwatchKey | null;
		kind: string | null;
	};

	/**
	 * The category row of a movement form and the tall sheet it opens: a search field, the categories
	 * grouped by kind (the movement's own kind first, then "Ambos"), a check on the selected one and a
	 * last "Nueva categoría" row (`oncreate`; hidden when unset). The sheet is portaled out of the form,
	 * so the value submits through a hidden input named `name`.
	 */
	let {
		items,
		kind,
		value = $bindable(''),
		name = 'categoryId',
		error,
		errorId,
		onclosed,
		oncreate
	}: {
		items: Item[];
		/** The movement's kind (`outcome` or `income`): which group comes first. */
		kind: string;
		value?: string;
		name?: string;
		error?: string;
		errorId?: string;
		/** Runs once the sheet has finished closing. */
		onclosed?: () => void;
		/** Closes the sheet and runs this ("Nueva categoría"); the row is hidden without it. */
		oncreate?: () => void;
	} = $props();

	const mounted = hydrated();
	let open = $state(false);
	let query = $state('');
	let trigger: HTMLElement | null = $state(null);
	let hidden: HTMLInputElement | null = $state(null);
	const labelId = $props.id();
	const valueId = `${labelId}-value`;

	const selected = $derived(value ? items.find((item) => item.id === value) : undefined);

	const own = $derived(kind === 'income' ? 'income' : 'outcome');
	const visible = $derived.by(() => {
		const q = query.trim().toLowerCase();
		return q ? items.filter((item) => item.name.toLowerCase().includes(q)) : items;
	});
	const groups = $derived(
		[
			{ key: own, items: visible.filter((item) => item.kind === own) },
			{ key: 'both', items: visible.filter((item) => item.kind === null) }
		].filter((g) => g.items.length)
	);

	/** Opens the list (a parent can ask for it, e.g. when a field is still missing). */
	export function openSheet() {
		query = '';
		open = true;
	}

	async function pick(id: string) {
		value = id;
		open = false;
		await tick();
		hidden?.dispatchEvent(new Event('change', { bubbles: true }));
		trigger?.focus();
	}
</script>

{#if mounted.current}
	<div class="picker-field">
		<Row
			item={false}
			class="scroll-mb-24"
			title={es.categories.picker}
			glyph={{ icon: 'tag', tone: 'neutral' }}
			haspopup
			invalid={!!error}
			describedby={error ? errorId : undefined}
			titleId={labelId}
			trailingId={valueId}
			labelledby="{labelId} {valueId}"
			bind:ref={trigger}
			onclick={openSheet}
		>
			{#snippet trailing()}
				<span class="chip">
					{#if selected}
						<Glyph icon={selected.icon} tone={toneOf(selected.color)} size="chip" />
						<span class="chip-name">{selected.name}</span>
					{:else}
						<span class="empty">{es.movements.choose}</span>
					{/if}
				</span>
			{/snippet}
		</Row>
		<input type="hidden" {name} {value} disabled={!value} bind:this={hidden} />
		{#if error}<p class="picker-error" id={errorId} role="alert">{error}</p>{/if}
	</div>
	<Sheet title={es.categories.picker} variant="tall" {onclosed} bind:open>
		<div class="picker-search">
			<SearchField
				name="category-search"
				oninput={(e) => (query = (e.currentTarget as HTMLInputElement).value)}
			/>
		</div>
		{#each groups as group (group.key)}
			<section class="picker-group">
				<SectionLabel
					text={es.categories.groups[group.key as keyof typeof es.categories.groups]}
					as="h3"
				/>
				<Group>
					{#each group.items as item (item.id)}
						<Row
							title={item.name}
							glyph={{ icon: item.icon, tone: toneOf(item.color) }}
							onclick={() => pick(item.id)}
							chevron={false}
						>
							{#snippet trailing()}{#if item.id === value}<Icon
										name="check"
										size="sm"
									/>{/if}{/snippet}
						</Row>
					{/each}
				</Group>
			</section>
		{/each}
		{#if oncreate}
			<Group>
				<Row
					class="create-row"
					title={es.categories.new}
					glyph={{ icon: 'plus' }}
					onclick={() => {
						open = false;
						oncreate();
					}}
				/>
			</Group>
		{/if}
	</Sheet>
{:else}
	<fieldset class="picker-fallback">
		<legend>{es.categories.picker}</legend>
		{#each items as item (item.id)}
			<label class="picker-option">
				<input type="radio" {name} value={item.id} bind:group={value} />
				<Glyph icon={item.icon} tone={toneOf(item.color)} size="chip" />
				{item.name}
			</label>
		{/each}
	</fieldset>
	{#if error}<p class="picker-error" id={errorId} role="alert">{error}</p>{/if}
{/if}

<style>
	.picker-field {
		display: flex;
		flex-direction: column;
	}

	.chip {
		display: inline-flex;
		align-items: center;
		justify-content: flex-end;
		gap: var(--space-3);
		min-width: 0;
	}

	.chip-name {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.empty {
		color: var(--text-muted);
		font-weight: 400;
	}

	.picker-search {
		margin-bottom: var(--space-4);
	}

	.picker-group {
		margin-bottom: var(--space-4);
	}

	/* The dashed plus glyph: an empty slot, not a category. */
	:global(.create-row .glyph) {
		background: transparent;
		outline: 1px dashed var(--border-strong);
		outline-offset: -1px;
	}

	.picker-error {
		padding: 0 var(--space-4) var(--space-3);
		color: var(--negative);
		font-size: var(--font-size-sm);
	}

	.picker-fallback {
		min-width: 0;
		padding: 0;
		border: 0;
	}

	.picker-fallback legend {
		padding: 0;
		color: var(--text-muted);
		font-size: var(--font-size-sm);
	}

	.picker-option {
		display: flex;
		flex-direction: row;
		align-items: center;
		gap: var(--space-3);
		min-height: var(--tap-target);
	}
</style>
