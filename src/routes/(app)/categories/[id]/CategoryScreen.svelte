<script lang="ts">
	import FormScreen from '#lib/components/forms/FormScreen.svelte';
	import { patchShallow } from '#lib/open-shallow.ts';
	import CategoryDetail from './CategoryDetail.svelte';
	import type { PageData } from './$types';

	let { data, onclose }: { data: PageData; onclose?: () => void } = $props();

	// A reload (archive, Deshacer, the drawer's refresh) brings the stored category back in; a save sets it at once.
	let detail = $derived({ category: data.category, disabledKinds: data.disabledKinds });
</script>

<FormScreen title={detail.category.name} {onclose} drawerProps={{ hideTitle: true }}>
	<CategoryDetail
		{data}
		{detail}
		onsaved={(next) => {
			detail = next;
			patchShallow('category', next);
		}}
	/>
</FormScreen>
