<script lang="ts">
	import { untrack, type ComponentProps } from 'svelte';
	import { resolve } from '$app/paths';
	import { es } from '#lib/copy/es.ts';
	import {
		CURRENCY_OPTIONS,
		formatAmountInput,
		formatMoney,
		isPositiveAmount,
		type Currency
	} from '#lib/money.ts';
	import FormShell from '#lib/components/forms/FormShell.svelte';
	import OptionPicker from '#lib/components/pickers/OptionPicker.svelte';
	import AmountInput from '#lib/components/AmountInput.svelte';
	import Group from '#lib/components/base/Group.svelte';
	import Row from '#lib/components/base/Row.svelte';
	import Segmented from '#lib/components/base/Segmented.svelte';

	type Picker = ComponentProps<typeof OptionPicker>['items'][number];
	type Errors = { categoryId?: string; amount?: string; currency?: string };

	/** The new-limit form, in a drawer: posts to /plan/limits/new and reports the result instead of navigating. */
	let {
		categories = [],
		initial
	}: {
		/** The categories on offer (none has a limit yet), each with its suggested limit. */
		categories?: (Picker & { suggested: Record<Currency, number> })[];
		initial: { categoryId: string; amount: string; currency: Currency };
	} = $props();

	let categoryId = $state(untrack(() => initial.categoryId));
	let amount = $state(untrack(() => initial.amount));
	let currency = $state<Currency>(untrack(() => initial.currency));
	const currencyOptions = CURRENCY_OPTIONS;

	// Errors from the drawer's post.
	let shown = $state<Errors>({});
	const suggested = $derived(categories.find((c) => c.id === categoryId)?.suggested[currency] ?? 0);
</script>

<FormShell
	action={resolve('plan/limits/new')}
	onfailure={(data: { errors?: Errors }) => (shown = data.errors ?? {})}
	canSave={categoryId !== '' && isPositiveAmount(amount)}
	cancel={false}
	scroll
>
	<Group outlineErrors>
		<li class:bad={shown.categoryId}>
			<OptionPicker
				name="categoryId"
				icon="tag"
				legend={es.ui.category}
				title={es.plan.limits.pickCategory}
				items={categories}
				bind:value={categoryId}
				placeholder={es.plan.limits.pick}
				error={shown.categoryId}
				errorId="lcategory-error"
			>
				{#snippet empty()}
					<p class="hint">{es.plan.limits.allUsed}</p>
				{/snippet}
			</OptionPicker>
		</li>
	</Group>

	<div class="field">
		<span id="lcurrency-label" class="visually-hidden">{es.ui.currency}</span>
		<Segmented
			name="currency"
			options={currencyOptions}
			bind:value={currency}
			labelledby="lcurrency-label"
		/>
		{#if shown.currency}<p class="error" role="alert">{shown.currency}</p>{/if}
	</div>

	<AmountInput
		bind:value={amount}
		{currency}
		error={shown.amount}
		id="lamount"
		look="capsule"
		tone="expense"
	/>

	{#if suggested > 0}
		<Group>
			<Row
				title={es.plan.limits.average}
				glyph={{ icon: 'chart', tone: 'neutral' }}
				chevron={false}
				onclick={() => (amount = formatAmountInput(suggested, currency))}
			>
				{#snippet trailing()}<span class="avg">{formatMoney(suggested, currency)}</span>{/snippet}
			</Row>
		</Group>
	{/if}
</FormShell>

<style>
	.field {
		display: flex;
		flex-direction: column;
		gap: var(--space-1);
	}

	.avg {
		color: var(--text-muted);
	}

	.error {
		color: var(--negative);
		font-size: var(--font-size-sm);
	}

	.hint {
		padding: var(--space-3) var(--space-4);
		color: var(--text-muted);
		font-size: var(--font-size-sm);
	}
</style>
