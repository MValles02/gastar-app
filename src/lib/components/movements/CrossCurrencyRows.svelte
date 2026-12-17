<script lang="ts">
	import { es } from '#lib/copy/es.ts';
	import Field from '#lib/components/base/Field.svelte';
	import Row from '#lib/components/base/Row.svelte';
	import { convertInput, formatMoney, type Currency } from '#lib/money.ts';

	/**
	 * A cross-currency transfer's Cotización field and En destino row (`<li>`s of the movement form's
	 * card): the rate is typed like any other field and saved with the form; En destino shows `amount`
	 * converted from `from` to `to` at that rate, or "—" while either is missing.
	 */
	let {
		rate = $bindable(),
		error,
		amount,
		from,
		to
	}: {
		/** The rate as typed, posted as `exchangeRate`. */
		rate: string;
		error?: string;
		/** The amount as typed. */
		amount: string;
		from: Currency;
		to: Currency;
	} = $props();

	const converted = $derived(convertInput(amount, rate, from, to));
</script>

<li data-invalid={!!error || undefined}>
	<Field
		icon="arrow-down-up"
		id="exchangeRate"
		name="exchangeRate"
		label={es.movements.rate}
		prefix={es.movements.ratePrefix}
		inputmode="numeric"
		amount
		required
		bind:value={rate}
		{error}
		errorId="rate-error"
	/>
</li>

{#snippet dest()}
	<span aria-live="polite">
		{#if converted !== null}
			<span class="font-semibold text-transfer">
				{formatMoney(converted, to)}
			</span>
		{:else}
			<span class="font-normal text-muted-foreground">—</span>
		{/if}
	</span>
{/snippet}

<Row
	title={es.movements.atDestination}
	glyph={{ icon: 'wallet', tone: 'neutral' }}
	trailing={dest}
/>
