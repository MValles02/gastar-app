<script lang="ts">
	import { resolve } from '$app/paths';
	import { toneOf } from '#lib/appearance.ts';
	import { es } from '#lib/copy/es.ts';
	import { formatMoney } from '#lib/money.ts';
	import { limitPace, wholePercent } from '#lib/plan.ts';
	import { withWizard } from '#lib/plan-wizard.ts';
	import DetailLifecycle from '#lib/components/DetailLifecycle.svelte';
	import FormScreen from '#lib/components/forms/FormScreen.svelte';
	import { closeAfterSave } from '#lib/components/forms/form-enhance.ts';
	import Amount from '#lib/components/base/Amount.svelte';
	import Glyph from '#lib/components/base/Glyph.svelte';
	import Meter from '#lib/components/base/Meter.svelte';
	import LimitForm from '../LimitForm.svelte';
	import type { PageData } from './$types';

	/** A category limit's drawer: this month's spend against it, the limit form (Guardar posts `?/update`), then Eliminar. */
	let { data, onclose }: { data: PageData; onclose: () => void } = $props();

	const currency = $derived(data.currency);
	const path = $derived(resolve(`/plan/limits/${data.category.id}` as ''));
	const spent = $derived(data.progress?.spent ?? 0);
	const limit = $derived(data.progress?.amount ?? 0);
	const pace = $derived(limitPace(spent, limit, data.elapsedShare));
	const tone = $derived(
		pace.over ? 'expense' : pace.fast ? 'warning' : toneOf(data.category.color)
	);
	const label = $derived(es.plan.limits.meterLabel(data.category.name));
</script>

<FormScreen title={label} {onclose} onsaved={closeAfterSave(onclose)}>
	<div class="detail">
		<div class="hero">
			<Glyph icon={data.category.icon} tone={toneOf(data.category.color)} size="hero" />
			<Amount size="hero" as="p" cents={spent} {currency} tone="expense" />
			<p class="of">{es.plan.limits.of(formatMoney(limit, currency))}</p>
			<Meter
				percent={Math.min(100, wholePercent(spent, limit))}
				{tone}
				{label}
				valueText={es.plan.limits.meterValue(
					formatMoney(spent, currency),
					formatMoney(limit, currency)
				)}
			/>
		</div>

		<LimitForm
			categories={[{ ...data.category, suggested: { [currency]: data.suggested } }]}
			initial={{ categoryId: data.category.id, amount: data.amount, currency }}
			action={withWizard(`${path}?/update`, data.wizard)}
			edit
		/>

		<DetailLifecycle
			{path}
			sheet="limit"
			can={{ canArchive: false, canUnarchive: false, canDelete: true }}
			messages={{
				deleteTitle: es.plan.limits.delete.title,
				deleteBody: es.plan.limits.delete.body
			}}
			actions={{ delete: withWizard(`${path}?/delete`, data.wizard) }}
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

	.hero > :global(.amount) {
		align-self: stretch;
	}

	.of {
		margin: 0;
		color: var(--text-muted);
		font-size: var(--font-size-sm);
	}
</style>
