<script lang="ts">
	import { untrack, type ComponentProps } from 'svelte';
	import { resolve } from '$app/paths';
	import { toneOf } from '#lib/appearance.ts';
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
	import Glyph from '#lib/components/base/Glyph.svelte';
	import Group from '#lib/components/base/Group.svelte';
	import Row from '#lib/components/base/Row.svelte';
	import Segmented from '#lib/components/base/Segmented.svelte';

	type Picker = ComponentProps<typeof OptionPicker>['items'][number];
	type Errors = { categoryId?: string; amount?: string; currency?: string };

	/**
	 * The limit form, in a drawer: create (posts to /plan/limits/new) or, with `edit`, a stored limit's
	 * (posts to `action`; its category and currency are locked). Reports the result instead of navigating.
	 */
	let {
		categories = [],
		initial,
		action = resolve('plan/limits/new'),
		edit = false
	}: {
		/** The categories on offer (none has a limit yet; on edit, the limit's own), each with its suggested limit. */
		categories?: (Picker & { suggested: Partial<Record<Currency, number>> })[];
		initial: { categoryId: string; amount: string; currency: Currency };
		action?: string;
		edit?: boolean;
	} = $props();

	let categoryId = $state(untrack(() => initial.categoryId));
	let amount = $state(untrack(() => initial.amount));
	let currency = $state<Currency>(untrack(() => initial.currency));

	// Errors from the drawer's post.
	let shown = $state<Errors>({});
	const category = $derived(categories.find((c) => c.id === categoryId));
	const suggested = $derived(category?.suggested[currency] ?? 0);
</script>

<FormShell
	{action}
	onfailure={(data: { errors?: Errors }) => (shown = data.errors ?? {})}
	canSave={categoryId !== '' && isPositiveAmount(amount)}
	cancel={false}
	scroll={!edit}
>
	<Group outlineErrors>
		{#if edit && category}
			<Row readonly title={es.ui.category} glyph={{ icon: 'tag', tone: 'neutral' }}>
				{#snippet trailing()}
					<span class="cat">
						<Glyph icon={category.icon} tone={toneOf(category.color)} size="chip" />
						<span class="cat-name">{category.name}</span>
					</span>
				{/snippet}
			</Row>
		{:else}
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
		{/if}
	</Group>

	<div class="field">
		<span id="lcurrency-label" class="visually-hidden">{es.ui.currency}</span>
		<Segmented
			name="currency"
			options={CURRENCY_OPTIONS}
			bind:value={currency}
			labelledby="lcurrency-label"
			disabled={edit}
		/>
		{#if shown.currency}<p class="error" role="alert">{shown.currency}</p>{/if}
	</div>

	<AmountInput bind:value={amount} {currency} error={shown.amount} id="lamount" tone="expense" />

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

	.cat {
		display: inline-flex;
		align-items: center;
		gap: var(--space-2);
		min-width: 0;
	}

	.cat-name {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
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
