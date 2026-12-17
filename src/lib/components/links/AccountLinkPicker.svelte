<script lang="ts">
	import { es } from '#lib/copy/es.ts';
	import CreateInPlace, { Created } from '#lib/components/forms/CreateInPlace.svelte';
	import OptionPicker, { type PickerItem } from '#lib/components/pickers/OptionPicker.svelte';
	import type { Currency } from '#lib/money.ts';

	/**
	 * The account an import source books into, in one currency (Banco Galicia, a Gmail card, Mercado
	 * Pago): a picker of the active accounts in `currency`, with "Nueva cuenta" in place. The pesos
	 * account is required, the dollar one optional. A `<li>` of the caller's form card.
	 */
	let {
		name,
		currency,
		title,
		legend = es.accounts.currency[currency],
		items,
		value = $bindable(),
		error
	}: {
		name: string;
		currency: Currency;
		/** The sheet's title. */
		title: string;
		legend?: string;
		items: PickerItem[];
		value: string;
		error?: string;
	} = $props();

	const created = new Created(() => currency);
</script>

<li data-invalid={!!error || undefined}>
	<OptionPicker
		{name}
		icon={currency === 'USD' ? 'dollar' : 'cash'}
		{legend}
		{title}
		items={[...items, ...created.accounts]}
		bind:value
		placeholder={currency === 'USD' ? es.profile.optional : es.profile.pick}
		empty={currency === 'USD' ? es.profile.noUsd : es.profile.needArs}
		create={created.account((a) => (value = a.id))}
		{error}
		errorId="{name}-error"
	/>
</li>

<CreateInPlace {created} />
