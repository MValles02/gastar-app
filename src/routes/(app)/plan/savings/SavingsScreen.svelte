<script lang="ts">
	import { untrack } from 'svelte';
	import { resolve } from '$app/paths';
	import { es } from '#lib/copy/es.ts';
	import { currentMonthName, formatPercentInput } from '#lib/locale.ts';
	import { formatAmountInput } from '#lib/money.ts';
	import { PLAN_CURRENCY, SAVINGS_FIELDS, savingsChoice, type SavingsUnit } from '#lib/plan.ts';
	import AmountInput from '#lib/components/AmountInput.svelte';
	import Segmented from '#lib/components/base/Segmented.svelte';
	import FormScreen from '#lib/components/forms/FormScreen.svelte';
	import FormShell from '#lib/components/forms/FormShell.svelte';
	import { closeAfterSave } from '#lib/components/forms/form-enhance.ts';
	import type { PageData } from './$types';

	let { data, onclose }: { data: PageData; onclose?: () => void } = $props();

	const unitOptions = [
		{ value: 'amount', label: es.plan.savings.amount },
		{ value: 'percent', label: es.plan.savings.percent }
	];

	// A preset or a percentage opens as percent, anything else as the fixed amount.
	const start = untrack(() => {
		const percent =
			savingsChoice(data, PLAN_CURRENCY).unit === 'percent' && data.savingsPercent !== null;
		return {
			unit: (percent ? 'percent' : 'amount') as SavingsUnit,
			value: percent
				? formatPercentInput(data.savingsPercent!)
				: formatAmountInput(data.savings, PLAN_CURRENCY)
		};
	});
	let unit = $state<SavingsUnit>(start.unit);
	let value = $state(start.value);
	let error = $state('');
</script>

<FormScreen
	title={es.plan.savings.title}
	{onclose}
	onsaved={onclose && closeAfterSave(onclose)}
	drawerProps={{ title: es.plan.savings.drawerTitle(currentMonthName()) }}
>
	<FormShell
		action={resolve('plan/savings') + '?/update'}
		onsubmit={() => (error = '')}
		onfailure={(failed: { errors?: { savings?: string } }) =>
			(error = failed.errors?.savings ?? '')}
		cancel={false}
	>
		<input type="hidden" name={SAVINGS_FIELDS.option} value="other" />
		<span id="savings-unit-label" class="visually-hidden">{es.plan.savings.title}</span>
		<Segmented
			name={SAVINGS_FIELDS.unit}
			options={unitOptions}
			bind:value={unit}
			labelledby="savings-unit-label"
		/>
		<AmountInput
			bind:value
			{error}
			name={SAVINGS_FIELDS.value}
			id="savings-value"
			look="capsule"
			currency={PLAN_CURRENCY}
			prefix={unit === 'percent' ? null : undefined}
			inputmode={unit === 'percent' ? 'decimal' : undefined}
		/>
	</FormShell>
</FormScreen>
