<script lang="ts">
	import { es } from '#lib/copy/es.ts';
	import FormScreen from '#lib/components/forms/FormScreen.svelte';
	import LimitDetail from './LimitDetail.svelte';
	import type { PageData } from './$types';

	let { data, onclose }: { data: PageData; onclose?: () => void } = $props();
</script>

<FormScreen
	title={es.plan.limits.meterLabel(data.category.name)}
	{onclose}
	drawerProps={{ hideTitle: true }}
>
	<LimitDetail {data} />
</FormScreen>
