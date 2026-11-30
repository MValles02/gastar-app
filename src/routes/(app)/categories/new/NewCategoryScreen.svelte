<script lang="ts">
	import { untrack } from 'svelte';
	import CategoryForm, {
		type CreatedCategory
	} from '#lib/components/categories/CategoryForm.svelte';
	import { es } from '#lib/copy/es.ts';
	import FormScreen from '#lib/components/forms/FormScreen.svelte';
	import { closeAfterSave } from '#lib/components/forms/form-enhance.ts';

	/**
	 * "Nueva categoría": a drawer over the Categorías list (shallow route, `onclose`) or, with
	 * `oncreated`, a drawer stacked over the movement drawer's form (`bind:open`; `oncreated` hands the
	 * new category back). Both post to the `/categories/new` action.
	 */
	let {
		open = $bindable(true),
		defaultKind = 'outcome',
		oncreated,
		onclose
	}: {
		open?: boolean;
		/** Preselected "Se usa para": the movement's type. */
		defaultKind?: 'income' | 'outcome';
		oncreated?: (category: CreatedCategory) => void;
		onclose?: () => void;
	} = $props();

	// Stacked over a movement form (page or drawer): a sub-task drawer this screen opens and closes.
	const stacked = untrack(() => !!oncreated && !onclose);

	async function created(category: CreatedCategory) {
		if (onclose) return closeAfterSave(onclose)();
		oncreated?.(category);
		open = false;
	}
</script>

<FormScreen title={es.categories.new} bind:open onclose={stacked ? () => (open = false) : onclose}>
	<!-- Stacked: rendered only while open, so every opening starts blank with the movement's kind. -->
	{#if open}
		<CategoryForm initial={{ kind: defaultKind }} oncreated={created} />
	{/if}
</FormScreen>
