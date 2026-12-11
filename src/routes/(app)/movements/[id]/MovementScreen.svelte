<script lang="ts">
	import { resolve } from '$app/paths';
	import { es } from '#lib/copy/es.ts';
	import DetailLifecycle from '#lib/components/DetailLifecycle.svelte';
	import FormScreen from '#lib/components/forms/FormScreen.svelte';
	import { closeAfterSave } from '#lib/components/forms/form-enhance.ts';
	import MovementForm from '../MovementForm.svelte';
	import type { PageData } from './$types';

	/** A movement's drawer: the movement form (Guardar posts `?/update`), then Eliminar. */
	let { data, onclose }: { data: PageData; onclose: () => void } = $props();

	const path = $derived(resolve(`movements/${data.movement.id}`));
</script>

<FormScreen
	title={es.movements.detailTitle}
	{onclose}
	onsaved={closeAfterSave(onclose)}
	drawerProps={{ title: data.movement.description }}
>
	<div class="detail">
		<MovementForm
			initial={data.values}
			accounts={data.accounts}
			categories={data.categories}
			action="{path}?/update"
			edit
			rules={data.rules}
			recurringId={data.movement.recurringId ?? ''}
		/>

		<DetailLifecycle
			{path}
			sheet="movement"
			can={{ canArchive: false, canUnarchive: false, canDelete: true }}
			messages={{ deleteTitle: es.movements.delete.title, deleteBody: es.movements.delete.body }}
		/>
	</div>
</FormScreen>

<style>
	.detail {
		display: flex;
		flex-direction: column;
		gap: var(--space-5);
	}
</style>
