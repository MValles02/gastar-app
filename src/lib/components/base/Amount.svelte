<script lang="ts">
	import { cssVars } from '#lib/css-vars.ts';
	import { formatMoney, type Currency } from '#lib/money.ts';

	/**
	 * Amount; decimals share its colour. No visible sign: colour carries it
	 * (`tone` income/expense/transfer; neutral inherits the text colour). Zero is always neutral. The sign
	 * stays for screen readers. `value`, `tile` and `hero` fill their box's width and shrink only when the
	 * amount would overflow it.
	 */
	let {
		cents,
		currency,
		tone,
		size = 'inline',
		as = 'span'
	}: {
		cents: number;
		currency: Currency;
		tone?: 'income' | 'expense' | 'transfer' | 'neutral';
		size?: 'inline' | 'row' | 'value' | 'tile' | 'hero';
		as?: 'span' | 'p' | 'dd';
	} = $props();

	const effective = $derived(
		cents === 0 ? 'neutral' : (tone ?? (cents < 0 ? 'expense' : 'neutral'))
	);
	const srSign = $derived(cents < 0 ? '-' : effective === 'income' && cents > 0 ? '+' : '');
	// formatMoney glues the symbol to the number ("US$1.250,50"); the symbol is everything before the first digit.
	const text = $derived(formatMoney(cents, currency));
	const symbol = $derived(text.slice(0, text.search(/\d/)));
	const num = $derived(text.slice(symbol.length));
	// ARS has no decimal part: cut at the end.
	const cut = $derived(num.includes(',') ? num.lastIndexOf(',') : num.length);

	const TONE = { income: 'text-positive', expense: 'text-destructive', transfer: 'text-transfer' };
	const SIZE = {
		inline: '',
		row: 'font-display font-size-base font-medium',
		value: 'block @container max-w-full self-stretch font-display font-size-value font-medium',
		tile: 'block @container max-w-full self-stretch font-display font-size-lg font-medium',
		hero: 'mt-1 block @container max-w-full self-stretch font-display text-hero font-medium tracking-hero'
	};
	const FIT = { inline: null, row: null, value: 'fit-value', tile: 'fit-lg', hero: 'fit-hero' };
</script>

{#snippet parts()}
	{#if srSign}<span class="sr-only">{srSign}</span>{/if}{#if symbol}<span>{symbol}</span>{/if}<span>
		{num.slice(0, cut)}<span>{num.slice(cut)}</span>
	</span>
{/snippet}

<!-- `amount` and data-size are hooks for the e2e specs (they read the figure out of a row or tile). -->
<svelte:element
	this={as}
	class={[
		'amount whitespace-nowrap tabular-nums',
		effective !== 'neutral' && TONE[effective],
		SIZE[size]
	]}
	data-size={size}
	{@attach FIT[size] ? cssVars({ '--chars': String(text.length) }) : undefined}
>
	{#if FIT[size]}<span class={FIT[size]}>{@render parts()}</span>{:else}{@render parts()}{/if}
</svelte:element>
