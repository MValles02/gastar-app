<script lang="ts">
	import { resolve } from '$app/paths';
	import { es } from '#lib/copy/es.ts';
	import { formatMoney, toCurrency } from '#lib/money.ts';
	import { withWizard } from '#lib/plan-wizard.ts';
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
	<div class="detail">
		<div class="hero">
			<Glyph category={{ icon: data.category.icon, color: data.category.color }} size="hero" />
			{#if data.previousAmount !== null}
				<p class="note">
					{es.plan.recurring.previous(formatMoney(data.previousAmount, toCurrency(data.currency)))}
				</p>
			{/if}
			{#if data.thisMonth}<p class="note">{data.thisMonth.label}</p>{/if}
		</div>

		<RecurringForm
			initial={data.values}
			accounts={data.accounts}
			categories={data.categories}
			type={data.type}
			action={withWizard(`${path}?/update`, data.wizard)}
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
				archive: `${path}?/archive`,
				unarchive: `${path}?/archive`,
				delete: withWizard(`${path}?/delete`, data.wizard)
			}}
			note={data.cannotRegister}
		/>
	</div>
</FormScreen>

<style>
	.detail {
		display: flex;
		flex-direction: column;
		gap: var(--space-5);
	}

	.hero {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--space-2);
		text-align: center;
	}

	.note {
		margin: 0;
		color: var(--text-muted);
		font-size: var(--font-size-sm);
	}
</style>
