<script lang="ts">
	import { es } from '#lib/copy/es.ts';
	import FormScreen from '#lib/components/forms/FormScreen.svelte';
	import RuleDetail from './RuleDetail.svelte';
	import type { PageData } from './$types';

	let { data, onclose }: { data: PageData; onclose?: () => void } = $props();
</script>

<FormScreen
	title={es.plan.title}
	{onclose}
	drawerProps={{ title: data.description, hideTitle: true }}
>
	<RuleDetail {data} />
</FormScreen>
