<script lang="ts">
	import { es } from '#lib/copy/es.ts';
	import FormScreen from '#lib/components/forms/FormScreen.svelte';
	import MovementDetail from './MovementDetail.svelte';
	import type { PageData } from './$types';

	let { data, onclose }: { data: PageData; onclose?: () => void } = $props();
</script>

<FormScreen
	title={es.movements.detailTitle}
	{onclose}
	drawerProps={{ title: data.movement.description, hideTitle: true, bare: true }}
>
	<MovementDetail {data} />
</FormScreen>
