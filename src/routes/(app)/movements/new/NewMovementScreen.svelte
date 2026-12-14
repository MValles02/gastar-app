<script lang="ts">
	import { es } from '#lib/copy/es.ts';
	import { highlightMovement } from '#lib/highlight.svelte.ts';
	import FormScreen from '#lib/components/forms/FormScreen.svelte';
	import { closeAfterSave } from '#lib/components/forms/form-enhance.ts';
	import MovementForm from '../MovementForm.svelte';
	import type { PageData } from './$types';

	// "Nuevo movimiento": the drawer the + button opens over the current screen. A category or an
	// account created from the form stacks over it (MovementForm) and is selected on return.
	let { data, onclose }: { data: PageData; onclose: () => void } = $props();

	const close = closeAfterSave(() => onclose(), es.movements.toasts.created);
	async function saved(id: string) {
		await close();
		highlightMovement(id);
	}
</script>

<FormScreen
	title={es.ui.newMovement}
	{onclose}
	drawerProps={{ bare: true, initialFocus: 'input[name="amount"]' }}
>
	<MovementForm
		initial={data.initial}
		accounts={data.accounts}
		categories={data.categories}
		repeatable
		onsaved={saved}
	/>
</FormScreen>
