<script lang="ts">
	import { es } from '#lib/copy/es.ts';
	import FormScreen from '#lib/components/forms/FormScreen.svelte';
	import { closeAfterSave } from '#lib/components/forms/form-enhance.ts';
	import LimitForm from '../LimitForm.svelte';
	import type { PageData } from './$types';

	let { data, onclose }: { data: PageData; onclose?: () => void } = $props();
</script>

<FormScreen
	title={es.plan.limits.new}
	{onclose}
	onsaved={onclose && closeAfterSave(onclose)}
	drawerProps={{ bare: true }}
>
	<LimitForm categories={data.categories} initial={data.initial} />
</FormScreen>
