<script lang="ts">
	import { es } from '#lib/copy/es.ts';
	import FormScreen from '#lib/components/forms/FormScreen.svelte';
	import DeleteForm from './DeleteForm.svelte';
	import type { PageData } from './$types';

	let { data, onclose }: { data: PageData; onclose?: () => void } = $props();
</script>

<FormScreen title={es.profile.delete.title} {onclose} drawerProps={{ hideTitle: true }}>
	<DeleteForm reauthMode={data.reauthMode} email={data.email} />
</FormScreen>
