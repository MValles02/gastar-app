<script lang="ts">
	import CategoryForm from '#lib/components/categories/CategoryForm.svelte';
	import { es } from '#lib/copy/es.ts';
	import FormScreen from '#lib/components/forms/FormScreen.svelte';
	import { closeAfterSave } from '#lib/components/forms/form-enhance.ts';

	/** "Nueva categoría": a drawer over the Categorías list (shallow route); posts to `/categories/new`. */
	let { onclose }: { onclose: () => void } = $props();
</script>

<FormScreen title={es.categories.new} {onclose}>
	<CategoryForm initial={{ kind: 'outcome' }} oncreated={closeAfterSave(onclose)} />
</FormScreen>
