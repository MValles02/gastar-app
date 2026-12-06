<script lang="ts">
	import { es } from '#lib/copy/es.ts';
	import type { Snippet } from 'svelte';
	import Row from '#lib/components/base/Row.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import InlineText from '#lib/components/InlineText.svelte';
	import { CURRENCY_SYMBOL, formatMoney, RATE_CURRENCY, type Currency } from '#lib/money.ts';

	/**
	 * A cross-currency transfer's Cotización and En destino rows (`<li>`s of a card), shared by the
	 * movement form and the movement detail. Tapping Cotización edits the rate in place.
	 */
	let {
		rate,
		rateCents,
		onsave,
		open = false,
		required = false,
		error,
		errorId,
		converted,
		destinationFirst = false,
		hidden
	}: {
		/** The rate as typed (InlineText's value). */
		rate: string;
		/** The rate shown, in hundredths; null shows "Ingresar". */
		rateCents: number | null;
		onsave: (next: string) => Promise<string | null>;
		open?: boolean;
		required?: boolean;
		/** Shown under the rate row; with `errorId` it also marks the rate input invalid. */
		error?: string;
		errorId?: string;
		/** The amount the destination gets; null shows "—". */
		converted: { cents: number; currency: Currency } | null;
		/** En destino above Cotización (the detail) instead of below it (the form). */
		destinationFirst?: boolean;
		/** Inside the rate row, after it (e.g. the form's hidden input). */
		hidden?: Snippet;
	} = $props();

	let rateInput: InlineText | undefined = $state();
	/** Focuses the rate input (when it is being edited). */
	export function focus() {
		rateInput?.focus();
	}
</script>

{#snippet rateValue()}
	<InlineText
		bind:this={rateInput}
		label={es.movements.rate}
		inputmode="numeric"
		prefix={es.movements.ratePrefix}
		value={rate}
		{open}
		{required}
		invalid={error && errorId ? errorId : undefined}
		{onsave}
	>
		{#snippet display()}
			<span class:placeholder={rateCents === null}>
				{rateCents !== null
					? `${CURRENCY_SYMBOL.USD}1 = ${formatMoney(rateCents, RATE_CURRENCY)}`
					: es.movements.enterRate}
			</span>
			<span class="chev"><Icon name="chevron-right" size="sm" /></span>
		{/snippet}
	</InlineText>
{/snippet}

{#snippet rateRow()}
	<li class:bad={!!error && !!errorId}>
		<Row
			item={false}
			title={es.movements.rate}
			glyph={{ icon: 'arrow-down-up', tone: 'neutral' }}
			trailing={rateValue}
			{error}
			{errorId}
		/>
		{@render hidden?.()}
	</li>
{/snippet}

{#snippet dest()}
	<span aria-live="polite">
		{#if converted}
			<span class="converted">{formatMoney(converted.cents, converted.currency)}</span>
		{:else}
			<span class="placeholder">—</span>
		{/if}
	</span>
{/snippet}

{#snippet destinationRow()}
	<Row
		title={es.movements.atDestination}
		glyph={{ icon: 'wallet', tone: 'neutral' }}
		trailing={dest}
	/>
{/snippet}

{#if destinationFirst}
	{@render destinationRow()}
	{@render rateRow()}
{:else}
	{@render rateRow()}
	{@render destinationRow()}
{/if}

<style>
	.converted {
		color: var(--transfer);
		font-weight: 600;
	}

	.placeholder {
		color: var(--text-muted);
		font-weight: 400;
	}

	/* The rate trigger shows its value with the chevron at the end. */
	li :global(.trigger) {
		display: flex;
		align-items: center;
		gap: var(--space-3);
		cursor: pointer;
	}

	li :global(.edit) {
		white-space: nowrap;
	}

	.chev {
		display: flex;
		flex: none;
		color: var(--text-muted);
	}
</style>
