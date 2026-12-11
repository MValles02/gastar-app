<script lang="ts">
	import { untrack } from 'svelte';
	import { CURRENCY_SYMBOL, formatMoney, type Currency } from '#lib/money.ts';
	import {
		otherSavings,
		presetPercent,
		SAVINGS_FIELDS,
		SAVINGS_PRESETS,
		savingsChoice,
		savingsFromPercent,
		type PlanSavings,
		type SavingsOption,
		type SavingsUnit
	} from '#lib/plan.ts';
	import FieldError from '#lib/components/base/FieldError.svelte';
	import Group from '#lib/components/base/Group.svelte';
	import Segmented from '#lib/components/base/Segmented.svelte';
	import Field from '#lib/components/base/Field.svelte';
	import OptionList from '#lib/components/pickers/OptionList.svelte';
	import { es } from '#lib/copy/es.ts';
	/**
	 * The Ahorro choice as a list (the wizard's step 3): Nada, 10 %, 20 %, Otro (a percentage or a fixed
	 * amount), each row showing what it saves. Nothing saves here; the choice posts with the surrounding
	 * form as hidden `savingsOption` plus the "Otro" fields.
	 */
	let {
		income,
		initial,
		error,
		currency
	}: {
		income: number;
		initial: PlanSavings;
		error?: string;
		currency: Currency;
	} = $props();

	const start = untrack(() => savingsChoice(initial, currency));

	let option = $state(start.option);
	let unit = $state(start.unit);
	let value = $state(start.value);

	const units: { value: SavingsUnit; label: string }[] = $derived([
		{ value: 'percent', label: '%' },
		{ value: 'amount', label: CURRENCY_SYMBOL[currency] }
	]);

	const meta = (savings: number) => formatMoney(savings, currency);

	// What the typed "Otro" value saves, or null while it is not valid yet.
	const formOther = $derived(otherSavings(unit, value, income)?.savings ?? null);

	/** What each row saves; null for "Otro" until it has a value. */
	function savingsOf(key: SavingsOption) {
		const preset = presetPercent(key);
		if (preset !== null) return savingsFromPercent(income, preset);
		if (key !== 'other') return 0;
		return option === 'other' ? formOther : null;
	}

	const rows: { key: SavingsOption; label: string }[] = [
		{ key: 'none', label: es.plan.savings.none },
		...SAVINGS_PRESETS.map((n) => ({ key: `${n}` as const, label: es.plan.savings.preset(n) })),
		{ key: 'other', label: es.plan.savings.other }
	];
</script>

<div class="list">
	<input type="hidden" name={SAVINGS_FIELDS.option} value={option} />
	<OptionList
		items={rows}
		key={(row) => row.key}
		title={(row) => row.label}
		meta={(row) => {
			const saved = savingsOf(row.key);
			return saved === null ? undefined : meta(saved);
		}}
		on={(row) => row.key === option}
		onpick={(row) => (option = row.key)}
	/>

	{#if option === 'other'}
		<Group>
			<li>
				<Field
					id="savings-value"
					name={SAVINGS_FIELDS.value}
					label={es.plan.savings.title}
					bind:value
					placeholder="0"
					inputmode="decimal"
					amount
					{error}
					errorId="savings-error"
				>
					{#snippet end()}
						<span id="savings-unit-label" class="visually-hidden">{es.plan.savings.unit}</span>
						<Segmented
							name={SAVINGS_FIELDS.unit}
							options={units}
							bind:value={unit}
							labelledby="savings-unit-label"
							fit
						/>
					{/snippet}
				</Field>
			</li>
		</Group>
	{:else}
		<FieldError message={error} />
	{/if}
</div>

<style>
	.list {
		display: flex;
		flex-direction: column;
		gap: var(--space-4);
	}
</style>
