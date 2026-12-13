<script lang="ts">
	import { formError } from '#lib/form.ts';
	import { CURRENCY_OPTIONS, type Currency } from '#lib/money.ts';
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import { es } from '#lib/copy/es.ts';
	import { replaceGoto } from '#lib/nav-stack.svelte.ts';
	import FieldError from '#lib/components/base/FieldError.svelte';
	import Segmented from '#lib/components/base/Segmented.svelte';
	import Button from '#lib/components/base/Button.svelte';

	/** The Pesos | Dólares switch of Inicio and Reportes (the same segmented switch as the forms), saved in the `currency` cookie. */
	let { value }: { value: Currency } = $props();

	let selected = $derived(value as string);
	let form: HTMLFormElement;
	let error = $state('');
</script>

<form
	method="POST"
	action="/currency"
	class="currency-tabs"
	bind:this={form}
	use:enhance={() => {
		error = '';
		return async ({ result, update }) => {
			if (result.type === 'failure') {
				// update() only applies the result on the action's own route, so keep it locally.
				error = formError(result.data) ?? '';
			} else if (result.type === 'redirect') {
				// Switching currency is not a new screen: overwrite the entry so back skips it.
				await replaceGoto(result.location, { refreshAll: true, reset: false });
				form?.querySelector<HTMLElement>('[role="radio"][aria-checked="true"]')?.focus();
			} else {
				await update({ reset: false });
			}
		};
	}}
>
	<input type="hidden" name="redirectTo" value={page.url.pathname + page.url.search} />
	<span id="currency-tabs-label" class="visually-hidden">{es.ui.currency}</span>
	<Segmented
		name="currency"
		options={CURRENCY_OPTIONS}
		bind:value={selected}
		labelledby="currency-tabs-label"
		fit
		onchange={() => form.requestSubmit()}
	/>
	<noscript><Button type="submit" variant="outline">{es.ui.apply}</Button></noscript>
	<FieldError message={error} />
</form>
