<script lang="ts" module>
	import type { SwatchKey } from '#lib/appearance.ts';
	import type { IconName } from '#lib/components/Icon.svelte';
	import type { Currency } from '#lib/money.ts';

	export type PickerItem = {
		id: string;
		name: string;
		icon: IconName;
		color: SwatchKey | null;
		meta?: string;
		archived?: boolean;
		/** The section the item is listed under (categories by kind). */
		group?: string;
		/** Shown at the end of the row, with `currency` (accounts in the new-movement drawer). */
		balance?: number;
		currency?: Currency;
	};
</script>

<script lang="ts">
	import { tick } from 'svelte';
	import { toneOf } from '#lib/appearance.ts';
	import Amount from '#lib/components/base/Amount.svelte';
	import FieldError from '#lib/components/base/FieldError.svelte';
	import Glyph from '#lib/components/base/Glyph.svelte';
	import Row from '#lib/components/base/Row.svelte';
	import SearchField from '#lib/components/base/SearchField.svelte';
	import { balanceTone } from '#lib/money.ts';
	import { es } from '#lib/copy/es.ts';
	import { plain } from '#lib/text.ts';
	import { archived } from '#lib/movement.ts';
	import { hydrated } from '#lib/hydrated.svelte.ts';
	import OptionList from './OptionList.svelte';
	import Picker from './Picker.svelte';

	/**
	 * The one single-choice picker (accounts, categories, fixed payments): a row that opens a sheet of
	 * options. `search` adds a search field and a tall sheet; items with a `group` are listed under it.
	 * `create` adds a last "Nueva …" row (create in place; it closes the sheet first) and shows under
	 * the `empty` hint when there is nothing to pick. The sheet is portaled out of the form, so the
	 * value submits through a hidden input named `name`; without JS it is a radio list.
	 */
	let {
		name,
		legend,
		title = legend,
		icon,
		items,
		value = $bindable(),
		placeholder,
		empty,
		error,
		errorId,
		excludeId,
		search = false,
		create,
		onclosed
	}: {
		name: string;
		legend: string;
		title?: string;
		/** A neutral glyph at the row's start. */
		icon?: IconName;
		items: PickerItem[];
		value: string;
		placeholder: string;
		/** Shown instead of the row when there is nothing to pick. */
		empty: string;
		error?: string;
		errorId?: string;
		excludeId?: string;
		search?: boolean;
		create?: { label: string; onclick: () => void };
		/** Runs once the list drawer has finished closing. */
		onclosed?: () => void;
	} = $props();

	const mounted = hydrated();
	let open = $state(false);
	let query = $state('');
	let list: ReturnType<typeof OptionList<PickerItem>> | undefined = $state();
	let hidden: HTMLInputElement | null = $state(null);
	const labelId = $props.id();

	const visible = $derived(items.filter((item) => item.id !== excludeId));
	const found = $derived.by(() => {
		const q = plain(query.trim());
		return q ? visible.filter((item) => plain(item.name).includes(q)) : visible;
	});
	// An empty value is the "none" placeholder: never shows an icon, even if an item has id ''.
	const selected = $derived(value ? visible.find((item) => item.id === value) : undefined);
	const createRow = $derived(
		create && {
			label: create.label,
			onclick: () => {
				open = false;
				create.onclick();
			}
		}
	);

	/** Opens the list (a parent can ask for it, e.g. when a field is still missing). */
	export function openSheet() {
		open = true;
		void focusList();
	}

	async function focusList() {
		query = '';
		await tick();
		list?.focusPicked();
	}

	const meta = (item: PickerItem) =>
		item.meta || item.archived ? archived(item.meta ?? '', !!item.archived) : undefined;
</script>

{#snippet current()}
	{#if selected}
		<Glyph icon={selected.icon} tone={toneOf(selected.color)} size="chip" />
		<span class="min-w-0 truncate">{selected.name}</span>
	{:else}
		{placeholder}
	{/if}
{/snippet}

{#snippet balance(item: PickerItem)}
	{#if item.balance !== undefined && item.currency}
		<Amount cents={item.balance} currency={item.currency} tone={balanceTone(item.balance)} />
	{/if}
{/snippet}

{#if visible.length === 0}
	<p class="px-row-x py-row-y font-size-sm text-muted-foreground">{empty}</p>
	{#if create}<Row
			item={false}
			title={create.label}
			glyph={{ icon: 'plus' }}
			onclick={create.onclick}
		/>{/if}
	<FieldError message={error} id={errorId} inset />
{:else if mounted.current}
	<div class="flex flex-col">
		<Picker
			{labelId}
			label={legend}
			{title}
			{icon}
			value={current}
			placeholder={!selected}
			strongPlaceholder
			valueClass="flex min-w-0 items-center justify-end gap-3"
			describedBy={error ? errorId : undefined}
			invalid={!!error}
			changeFrom={hidden}
			tall={search}
			onopen={focusList}
			{onclosed}
			bind:open
		>
			{#snippet children(pick)}
				{#if search}
					<div class="mb-4">
						<SearchField
							name="{name}-search"
							oninput={(e) => (query = (e.currentTarget as HTMLInputElement).value)}
						/>
					</div>
				{/if}
				<OptionList
					items={found}
					key={(item) => item.id}
					title={(item) => item.name}
					glyph={(item) => ({ icon: item.icon, tone: toneOf(item.color) })}
					description={meta}
					value={(item) => item.id}
					group={(item) => item.group ?? ''}
					on={(item) => item.id === value}
					onpick={(item) => pick(() => (value = item.id))}
					end={balance}
					create={createRow}
					empty={search ? { icon: 'search', text: es.ui.noResults } : undefined}
					arrowKeys
					bind:this={list}
				/>
			{/snippet}
		</Picker>
		<input type="hidden" {name} {value} disabled={!value} bind:this={hidden} />
		<FieldError message={error} id={errorId} inset />
	</div>
{:else}
	<fieldset class="min-w-0 border-0 p-0">
		<legend class="px-row-x pt-row-y font-size-sm text-muted-foreground">{legend}</legend>
		{#each visible as item (item.id)}
			<!-- No-JS fallback: the same row as the trigger, option left, radio right. -->
			<label
				class="relative flex min-h-hero cursor-pointer flex-row items-center gap-3 border-border px-row-x font-size-base text-foreground not-first-of-type:border-t after:size-5 after:flex-none after:rounded-full after:border-2 after:border-input has-checked:after:border-primary has-checked:after:bg-primary has-checked:after:shadow-radio-checked has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-ring"
			>
				<input class="sr-only" type="radio" {name} value={item.id} bind:group={value} />
				<Glyph icon={item.icon} tone={toneOf(item.color)} />
				<span class="min-w-0 flex-1 truncate">{item.name}</span>
				{#if meta(item)}<span class="flex-none font-size-sm text-muted-foreground">
						{meta(item)}
					</span>{/if}
			</label>
		{/each}
	</fieldset>
	<FieldError message={error} id={errorId} inset />
{/if}
