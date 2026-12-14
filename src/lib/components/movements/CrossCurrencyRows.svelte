<script lang="ts">
	import { es } from '#lib/copy/es.ts';
	import Field from '#lib/components/base/Field.svelte';
	import Row from '#lib/components/base/Row.svelte';
	import { formatMoney, type Currency } from '#lib/money.ts';

	/**
	 * A cross-currency transfer's Cotización field and En destino row (`<li>`s of the movement form's
	 * card): the rate is typed like any other field and saved with the form.
	 */
	let {
		rate = $bindable(),
		error,
		converted
	}: {
		/** The rate as typed, posted as `exchangeRate`. */
		rate: string;
		error?: string;
		/** The amount the destination gets; null shows "—". */
		converted: { cents: number; currency: Currency } | null;
	} = $props();
</script>

<li class:bad={!!error}>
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
		{#if converted}
			<span class="converted">{formatMoney(converted.cents, converted.currency)}</span>
		{:else}
			<span class="placeholder">—</span>
		{/if}
	</span>
{/snippet}

<Row
	title={es.movements.atDestination}
	glyph={{ icon: 'wallet', tone: 'neutral' }}
	trailing={dest}
/>

<style>
	.converted {
		color: var(--color-transfer);
		font-weight: 600;
	}

	.placeholder {
		color: var(--color-muted-foreground);
		font-weight: 400;
	}
</style>
