<script lang="ts">
	import { appear } from '#lib/motion.ts';
	import { groupedAmount } from '#lib/amount-input.ts';
	import { es } from '#lib/copy/es.ts';
	import { CURRENCY_SYMBOL, DEFAULT_CURRENCY, type Currency } from '#lib/money.ts';

	/**
	 * Big centered amount (no label). The accessible name is "Monto". `look="capsule"`: a pill capsule
	 * with the large value centred in it, tinted by `tone`.
	 */
	let {
		value = $bindable(),
		currency,
		error,
		name = 'amount',
		id = 'amount',
		autofocus = false,
		tone,
		look = 'plain',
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
		tone?: 'income' | 'expense' | 'neutral';
		look?: 'plain' | 'capsule';
		/** The text before the digits; defaults to the currency symbol, `null` shows none (a percentage). */
		prefix?: string | null;
		inputmode?: 'numeric' | 'decimal';
	} = $props();
</script>

<div class="amount-block">
	<label
		class="amount"
		class:sm={value.length > 11}
		class:capsule={look === 'capsule'}
		data-tone={tone}
	>
		<span class="visually-hidden">{es.ui.amount}</span>
		{#if prefix !== null}<span class="currency"
				>{prefix ?? CURRENCY_SYMBOL[currency ?? DEFAULT_CURRENCY]}</span
			>{/if}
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
	{#if error}<p class="error" id="{id}-error" role="alert" in:appear>{error}</p>{/if}
</div>

<style>
	.amount-block {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--space-1);
	}

	.amount-block:has(.capsule) {
		align-items: stretch;
	}

	.amount {
		--amount-tone: var(--text);
		display: flex;
		flex-direction: row;
		align-items: baseline;
		justify-content: center;
		gap: var(--space-2);
		max-width: 100%;
		padding: var(--space-4) 0 var(--space-1);
		color: var(--text);
		border-bottom: 2px solid transparent;
	}

	.amount[data-tone] {
		--amount-tone: var(--tone);
	}

	/* No box on the input: the underline and the caret are the focus cue. */
	.amount:focus-within {
		border-bottom-color: var(--primary);
	}

	/* The tinted capsule (64px): the border and the digits follow the type's tone. */
	.amount.capsule {
		align-items: center;
		height: calc(var(--size-hero) + var(--space-2));
		padding: 0 var(--space-5);
		border: 1px solid color-mix(in srgb, var(--amount-tone) 35%, var(--border));
		border-radius: var(--radius-pill);
		background: color-mix(in srgb, var(--amount-tone) var(--tint-soft), var(--surface));
	}

	.amount.capsule:focus-within {
		border-color: var(--ring);
		box-shadow: 0 0 0 3px color-mix(in oklab, var(--ring) 50%, transparent);
	}

	.currency {
		font-family: var(--font-display);
		font-size: var(--font-size-lg);
		font-weight: 500;
		color: var(--text-muted);
	}

	.amount .amount-input {
		flex: 0 1 auto;
		width: auto;
		min-width: 2ch;
		max-width: 100%;
		field-sizing: content;
		min-height: 3.5rem;
		padding: 0 var(--space-1);
		border: 0;
		outline: none;
		box-shadow: none;
		caret-color: var(--primary);
		color: var(--amount-tone);
		background: transparent;
		font-family: var(--font-display);
		font-size: var(--font-size-hero);
		font-weight: 500;
		text-align: center;
		font-variant-numeric: tabular-nums;
	}

	.amount.capsule .amount-input {
		min-height: 0;
		height: 100%;
	}

	.amount.sm .amount-input {
		font-size: var(--font-size-hero);
	}

	.amount .amount-input::placeholder {
		color: var(--text-muted);
		opacity: 1;
	}

	.error {
		text-align: center;
		color: var(--negative);
		font-size: var(--font-size-sm);
	}
</style>
