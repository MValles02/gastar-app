<script lang="ts">
	import FieldError from '#lib/components/base/FieldError.svelte';
	import { groupedAmount } from '#lib/amount-input.ts';
	import { es } from '#lib/copy/es.ts';
	import { CURRENCY_SYMBOL, DEFAULT_CURRENCY, type Currency } from '#lib/money.ts';

	/**
	 * Big centered amount (no label). The accessible name is "Monto". A pill capsule with the
	 * large value centred in it, neutral background, digits coloured by `tone`.
	 */
	let {
		value = $bindable(),
		currency,
		error,
		name = 'amount',
		id = 'amount',
		autofocus = false,
		tone,
		prefix,
		inputmode
	}: {
		value: string;
		currency?: Currency;
		error?: string;
		name?: string;
		id?: string;
		autofocus?: boolean;
		/** Colour of the digits by movement type; defaults to the text colour. */
		tone?: 'income' | 'expense' | 'transfer' | 'neutral';
		/** The text before the digits; defaults to the currency symbol, `null` shows none (a percentage). */
		prefix?: string | null;
		inputmode?: 'numeric' | 'decimal';
	} = $props();
</script>

<div class="amount-block">
	<label class={['amount', tone && `tone-${tone}`]} class:sm={value.length > 11} data-tone={tone}>
		<span class="sr-only">{es.ui.amount}</span>
		{#if prefix !== null}<span class="currency">
				{prefix ?? CURRENCY_SYMBOL[currency ?? DEFAULT_CURRENCY]}
			</span>{/if}
		<!-- svelte-ignore a11y_autofocus -->
		<input
			{id}
			{name}
			class="amount-input"
			type="text"
			inputmode={inputmode ?? (currency === 'USD' ? 'decimal' : 'numeric')}
			placeholder={currency === 'USD' ? '0,00' : '0'}
			autocomplete="off"
			{autofocus}
			bind:value
			{@attach groupedAmount}
			aria-invalid={error ? 'true' : undefined}
			aria-describedby={error ? `${id}-error` : undefined}
		/>
	</label>
	<FieldError message={error} id="{id}-error" center />
</div>

<style>
	.amount-block {
		display: flex;
		flex-direction: column;
		align-items: stretch;
		gap: var(--space-1);
	}

	/* The capsule (64px): a neutral surface, only the digits follow the type's tone. */
	.amount {
		--amount-tone: var(--color-foreground);
		display: flex;
		flex-direction: row;
		align-items: center;
		justify-content: center;
		gap: 0.125rem;
		max-width: 100%;
		height: calc(var(--spacing-hero) + var(--space-2));
		padding: 0 var(--space-5);
		color: var(--color-foreground);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-pill);
		background: var(--color-card);
	}

	.amount[data-tone] {
		--amount-tone: var(--tone);
	}

	/* The same focus state as the form rows: the capsule fills, no ring. */
	.amount:focus-within {
		background: var(--color-muted);
	}

	.currency {
		font-family: var(--font-display);
		font-size: var(--text-lg);
		font-weight: 500;
		color: var(--color-muted-foreground);
	}

	.amount .amount-input {
		flex: 0 1 auto;
		width: auto;
		min-width: 2ch;
		max-width: 100%;
		field-sizing: content;
		height: 100%;
		padding: 0;
		border: 0;
		outline: none;
		box-shadow: none;
		caret-color: var(--amount-tone);
		color: var(--amount-tone);
		background: transparent;
		font-family: var(--font-display);
		font-size: var(--text-hero);
		font-weight: 500;
		text-align: center;
		font-variant-numeric: tabular-nums;
	}

	.amount.sm .amount-input {
		font-size: var(--text-hero);
	}

	.amount .amount-input::placeholder {
		color: var(--color-muted-foreground);
		opacity: 1;
	}
</style>
