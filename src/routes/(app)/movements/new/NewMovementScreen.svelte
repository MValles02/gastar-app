<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { es } from '#lib/copy/es.ts';
	import { highlightMovement } from '#lib/highlight.svelte.ts';
	import { undoMovementSaved } from '#lib/movement-saved.ts';
	import FormScreen from '#lib/components/forms/FormScreen.svelte';
	import MovementForm from '../MovementForm.svelte';
	import type { PageData } from './$types';

	// "Nuevo movimiento": the drawer the + button opens over the current screen. A category or an
	// account created from the form stacks over it (MovementForm) and is selected on return.
	let { data, onclose }: { data: PageData; onclose?: () => void } = $props();

	async function saved({ id, ruleId }: { id: string; ruleId: string | null }) {
		undoMovementSaved(id, ruleId);
		// Refresh before the pop: a popstate landing first reuses the stale loads.
		await invalidateAll();
		onclose?.();
		highlightMovement(id);
	}
</script>

<FormScreen
	title={es.ui.newMovement}
	close={{ href: resolve('movements'), label: es.ui.close }}
	{onclose}
	drawerProps={{ hideTitle: true, bare: true, initialFocus: 'input[name="amount"]' }}
>
	<MovementForm
		initial={data.initial}
		accounts={data.accounts}
		categories={data.categories}
		returnTo={page.url.pathname + page.url.search}
		repeatable
		onsaved={saved}
	/>
</FormScreen>
