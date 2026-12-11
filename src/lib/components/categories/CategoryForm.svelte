<script lang="ts" module>
	import type { CategoryIconKey, SwatchKey } from '#lib/appearance.ts';

	export type CreatedCategory = {
		id: string;
		name: string;
		icon: CategoryIconKey;
		color: SwatchKey;
		kind: 'income' | 'outcome' | null;
	};
</script>

<script lang="ts">
	import { untrack } from 'svelte';
	import { resolve } from '$app/paths';
	import { KIND_OPTIONS } from '#lib/movement.ts';
	import { es } from '#lib/copy/es.ts';
	import { createdId } from '#lib/toast-flags.ts';
	import { CATEGORY_ICONS, toCategoryIconKey } from '#lib/appearance.ts';
	import FormShell from '#lib/components/forms/FormShell.svelte';
	import GlyphNameHead from '#lib/components/GlyphNameHead.svelte';
	import Group from '#lib/components/base/Group.svelte';
	import Segmented from '#lib/components/base/Segmented.svelte';

	type Values = Partial<Record<'name' | 'color' | 'icon' | 'kind', string | null>>;
	type Errors = Partial<Record<keyof Values, string>>;

	/**
	 * The category form, in a drawer: create (posts to /categories/new) or edit (`action` is the
	 * category's `?/update`). Guardar waits for a name; a create hands the new category to `oncreated`
	 * instead of navigating.
	 */
	let {
		initial = {},
		action = resolve('categories/new'),
		disabledKinds = [],
		oncreated
	}: {
		initial?: Values;
		action?: string;
		/** Kinds the category's movements rule out ('' for both never is). */
		disabledKinds?: readonly string[];
		/** The category was created. */
		oncreated?: (category: CreatedCategory) => void;
	} = $props();

	const kindOptions = [...KIND_OPTIONS, { value: '', label: es.categories.kind.both }].map((o) => ({
		...o,
		disabled: disabledKinds.includes(o.value)
	}));

	let name = $state(untrack(() => initial.name ?? ''));
	let color = $state(untrack(() => (initial.color ?? 'green') as SwatchKey));
	let icon = $state(untrack(() => toCategoryIconKey(initial.icon ?? null) ?? 'tag'));
	let kind = $state(untrack(() => initial.kind ?? ''));

	// Errors from the drawer's post.
	let shown = $state<Errors>({});
	const firstError = $derived(Object.values(shown).find(Boolean));

	function created(location: string) {
		oncreated?.({
			id: createdId(location),
			name: name.trim(),
			icon,
			color,
			kind: kind === 'income' || kind === 'outcome' ? kind : null
		});
	}
</script>

<FormShell
	{action}
	onsubmit={() => (shown = {})}
	onfailure={(data: { errors?: Errors }) => (shown = data.errors ?? {})}
	onsaved={oncreated && created}
	cancel={false}
	canSave={!!name.trim()}
>
	<Group outlineErrors>
		<GlyphNameHead
			bind:name
			bind:icon
			bind:color
			icons={CATEGORY_ICONS}
			invalid={!!shown.name}
			describedby={firstError ? 'category-error' : undefined}
		/>
	</Group>
	{#if firstError}<p class="error" id="category-error" role="alert">{firstError}</p>{/if}

	<div class="kind">
		<span id="category-kind-label" class="label">{es.categories.kind.title}</span>
		<Segmented
			name="kind"
			options={kindOptions}
			bind:value={kind}
			labelledby="category-kind-label"
		/>
	</div>
</FormShell>

<style>
	/* Label above, the control across the full row, so the options do not squeeze and wrap. */
	.kind {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
	}

	.label {
		font-size: 0.8125rem;
		font-weight: 500;
		color: var(--text-muted);
	}

	.error {
		color: var(--negative);
		font-size: var(--font-size-sm);
	}
</style>
