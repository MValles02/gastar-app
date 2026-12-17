<script lang="ts">
	import { resolve } from '$app/paths';
	import { es } from '#lib/copy/es.ts';
	import { formatMoney, toCurrency } from '#lib/money.ts';
	import DetailLifecycle from '#lib/components/DetailLifecycle.svelte';
	import FormScreen from '#lib/components/forms/FormScreen.svelte';
	import { closeAfterSave } from '#lib/components/forms/form-enhance.ts';
	import Glyph from '#lib/components/base/Glyph.svelte';
	import RecurringForm from '../RecurringForm.svelte';
	import type { PageData } from './$types';

	/**
	 * A fixed payment / income's drawer: how it stands this month, the rule form (Guardar posts
	 * `?/update`), then Desactivar / Activar and Eliminar.
	 */
	let { data, onclose }: { data: PageData; onclose: () => void } = $props();

	const path = $derived(resolve(`plan/recurring/${data.id}`));
	const lifecycle = es.lifecycle.rule;
	const noun = $derived(data.type === 'income' ? lifecycle.noun.income : lifecycle.noun.outcome);
</script>

<FormScreen
	title={es.plan.title}
	{onclose}
	onsaved={closeAfterSave(onclose)}
	drawerProps={{ title: data.description }}
>
	<div class="flex flex-col gap-6">
		<div class="flex flex-col items-center gap-2 text-center">
			<Glyph category={{ icon: data.category.icon, color: data.category.color }} size="hero" />
			{#if data.previousAmount !== null}
				<p class="font-size-sm text-muted-foreground">
					{es.plan.recurring.previous(formatMoney(data.previousAmount, toCurrency(data.currency)))}
				</p>
			{/if}
			{#if data.thisMonth}<p class="font-size-sm text-muted-foreground">
					{data.thisMonth.label}
				</p>{/if}
		</div>

		<RecurringForm
			initial={data.values}
			accounts={data.accounts}
			categories={data.categories}
			type={data.type}
			action={`${path}?/update`}
			edit
			endsMonthLabel={data.endsMonthLabel}
		/>

		<DetailLifecycle
			{path}
			sheet="rule"
			archiveIcon="pause"
			unarchiveIcon="play"
			can={{ canArchive: !data.archived, canUnarchive: data.archived, canDelete: true }}
			messages={{
				archive: lifecycle.archive,
				archiveTitle: lifecycle.archiveTitle(noun),
				archiveBody: lifecycle.archiveBody,
				unarchive: lifecycle.unarchive,
				deleteTitle: lifecycle.deleteTitle(noun),
				deleteBody: lifecycle.deleteBody
			}}
			actions={{
				delete: `${path}?/delete`
			}}
			note={data.cannotRegister}
		/>
	</div>
</FormScreen>
