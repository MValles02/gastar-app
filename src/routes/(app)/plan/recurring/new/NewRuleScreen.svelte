<script lang="ts">
	import { es } from '#lib/copy/es.ts';
	import FormScreen from '#lib/components/forms/FormScreen.svelte';
	import { closeAfterSave } from '#lib/components/forms/form-enhance.ts';
	import RecurringForm from '../RecurringForm.svelte';
	import type { PageData } from './$types';

	let { data, onclose }: { data: PageData; onclose?: () => void } = $props();

	const title = $derived(
		data.type === 'income' ? es.plan.recurring.newIncome : es.plan.recurring.newOutcome
	);
</script>

<FormScreen
	{title}
	{onclose}
	onsaved={onclose && closeAfterSave(onclose)}
	drawerProps={{ hideTitle: true, bare: true }}
>
	<RecurringForm
		initial={data.initial}
		accounts={data.accounts}
		categories={data.categories}
		type={data.type}
	/>
</FormScreen>
