<script lang="ts">
	import { es } from '#lib/copy/es.ts';
	import FormScreen from '#lib/components/forms/FormScreen.svelte';
	import MovementDetail from './MovementDetail.svelte';
	import type { PageData } from './$types';

	let { data, onclose }: { data: PageData; onclose: () => void } = $props();

	// The title follows a saved description at once; a reload brings the stored one back in.
	let title = $derived(data.movement.description);
</script>

<FormScreen title={es.movements.detailTitle} {onclose} drawerProps={{ title, bare: true }}>
	<MovementDetail {data} onsaved={(m) => (title = m.description)} />
</FormScreen>
