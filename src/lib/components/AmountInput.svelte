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

<div class="flex flex-col items-stretch gap-1">
	<!-- The capsule (64px): a neutral surface, only the digits follow the type's tone; it fills on focus like the form rows. -->
	<label
		class="flex h-16 max-w-full flex-row items-center justify-center gap-0.5 rounded-full border border-border bg-card px-6 text-foreground focus-within:bg-muted"
	>
		<span class="sr-only">{es.ui.amount}</span>
		{#if prefix !== null}<span class="font-display font-size-lg font-medium text-muted-foreground">
				{prefix ?? CURRENCY_SYMBOL[currency ?? DEFAULT_CURRENCY]}
			</span>{/if}
		<!-- svelte-ignore a11y_autofocus -->
		<input
			{id}
			{name}
			class={[
				'h-full w-auto max-w-full min-w-2ch flex-initial border-0 bg-transparent p-0 text-center font-display font-size-hero font-medium tabular-nums shadow-none outline-none field-sizing-content placeholder:text-muted-foreground',
				tone ? `tone-${tone} text-(--tone) caret-(--tone)` : 'text-foreground caret-foreground'
			]}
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
