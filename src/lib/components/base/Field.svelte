<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLInputAttributes } from 'svelte/elements';
	import Glyph from '#lib/components/base/Glyph.svelte';
	import Icon, { type IconName } from '#lib/components/Icon.svelte';
	import { groupedAmount } from '#lib/amount-input.ts';
	import { es } from '#lib/copy/es.ts';
	import FieldError from '#lib/components/base/FieldError.svelte';

	/**
	 * Labelled text input as a card row: the muted label at the left and the value right-aligned (sits
	 * inside the caller's `<li>`; a `password` type adds the show/hide button). Under the field: the
	 * error, else the hint, both on `errorId` so the input's `aria-describedby` never changes when an
	 * error appears.
	 */
	let {
		id,
		name,
		label,
		value = $bindable(''),
		type = 'text',
		icon,
		amount = false,
		prefix,
		end,
		error,
		errorId = `${id}-error`,
		hint,
		describedby,
		invalid = false,
		autocomplete,
		autocapitalize,
		inputmode,
		placeholder,
		maxlength,
		minlength,
		required = false,
		form
	}: {
		id: string;
		name: string;
		label: string;
		value?: string;
		type?: 'text' | 'email' | 'password';
		/** A neutral glyph before the label; the hint and error indent to the label text. */
		icon?: IconName;
		/** Group thousands as the user types (whole-pesos / decimal amounts). */
		amount?: boolean;
		/** Muted text before the input (e.g. the currency symbol), so an empty row reads "$ 0". */
		prefix?: string;
		/** Content after the input, inside the row (sibling of the label). */
		end?: Snippet;
		error?: string;
		errorId?: string;
		hint?: string;
		/** Extra id(s) for `aria-describedby`, after the error/hint id. */
		describedby?: string;
		/** `aria-invalid` without an error message of its own. */
		invalid?: boolean;
		autocomplete?: HTMLInputAttributes['autocomplete'];
		autocapitalize?: HTMLInputAttributes['autocapitalize'];
		inputmode?: HTMLInputAttributes['inputmode'];
		placeholder?: string;
		maxlength?: number;
		minlength?: number;
		required?: boolean;
		/** `id` of a `<form>` elsewhere in the page this input submits with. */
		form?: string;
	} = $props();

	let reveal = $state(false);

	const kind = $derived(type === 'password' && reveal ? 'text' : type);
	const described = $derived(
		[error || hint ? errorId : '', describedby].filter(Boolean).join(' ') || undefined
	);
	const bad = $derived(error || invalid ? ('true' as const) : undefined);
</script>

{#snippet message()}
	{#if error}
		<FieldError message={error} id={errorId} inset />
	{:else if hint}
		<p
			class={['pb-3 font-size-sm text-muted-foreground', icon ? 'ps-15 pe-row-x' : 'px-row-x']}
			id={errorId}
		>
			{hint}
		</p>
	{/if}
{/snippet}

<div>
	<!-- Same focus state as every form row: the row fills, the input draws no ring. -->
	<div class="flex items-center gap-3 px-row-x focus-within:bg-muted">
		<label
			class="flex min-h-14 min-w-0 flex-1 cursor-text flex-row items-center gap-3 font-size-base text-foreground"
			for={id}
		>
			{#if icon}<Glyph {icon} tone="neutral" />{/if}
			<span class="flex-none text-muted-foreground">{label}</span>
			{#if prefix}<span class="ms-auto -me-2 flex-none text-muted-foreground">{prefix}</span>{/if}
			<input
				{id}
				{name}
				{form}
				type={kind}
				{maxlength}
				{minlength}
				{inputmode}
				{required}
				{placeholder}
				autocomplete={autocomplete ?? 'off'}
				{autocapitalize}
				bind:value
				{@attach (node) => (amount ? groupedAmount(node) : undefined)}
				aria-invalid={bad}
				aria-describedby={described}
				class={[
					'min-h-14 w-auto scroll-mb-24 rounded-none border-0 bg-transparent p-0 text-right placeholder:text-muted-foreground focus-visible:outline-none',
					prefix ? 'min-w-ch flex-initial field-sizing-content' : 'min-w-0 shrink grow basis-16'
				]}
			/>
		</label>
		{#if type === 'password'}
			<!-- The icon is small; the ::after grows the hit area to the tap target. -->
			<button
				type="button"
				class="relative inline-flex size-pill flex-none cursor-pointer items-center justify-center rounded-full bg-transparent text-muted-foreground after:absolute after:-inset-1.5"
				aria-pressed={reveal}
				onclick={() => (reveal = !reveal)}
			>
				<Icon name={reveal ? 'eye-off' : 'eye'} size="sm" />
				<span class="sr-only">
					{reveal ? es.ui.hidePassword : es.ui.showPassword}
				</span>
			</button>
		{/if}
		{#if end}{@render end()}{/if}
	</div>
	{@render message()}
</div>
