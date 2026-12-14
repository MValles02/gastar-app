<script lang="ts">
	import FieldError from '#lib/components/base/FieldError.svelte';
	import Button from '#lib/components/base/Button.svelte';
	import { hydrated } from '#lib/hydrated.svelte.ts';
	import { MAX_DAY_OF_MONTH } from '#lib/constants.ts';
	import { es } from '#lib/copy/es.ts';
	import Picker from './Picker.svelte';

	/**
	 * "Día del mes" row: opens a grid of the days 1 to MAX_DAY_OF_MONTH (the last one means the month's last day; the server clamps it). Posts
	 * `dayOfMonth` through a hidden input, as the drawer is portaled out of any form. Without JavaScript: a
	 * number input.
	 */
	let {
		value = $bindable(''),
		error
	}: {
		/** The day as text ("5"), or '' when none. */
		value?: string;
		error?: string;
	} = $props();

	const labelId = $props.id();
	const errorId = `${labelId}-error`;
	const mounted = hydrated();

	const days = Array.from({ length: MAX_DAY_OF_MONTH }, (_, i) => String(i + 1));
</script>

{#if mounted.current}
	<Picker
		{labelId}
		label={es.ui.dayOfMonth.label}
		icon="calendar"
		value={value || es.ui.dayOfMonth.pick}
		placeholder={!value}
		strongPlaceholder
		describedBy={error ? errorId : undefined}
	>
		{#snippet children(pick)}
			<div class="grid grid-cols-7 gap-1">
				{#each days as d (d)}
					<Button
						type="button"
						variant={d === value ? 'default' : 'ghost'}
						class="h-10 rounded-full px-0 text-base {d === value ? 'font-semibold' : 'font-normal'}"
						aria-pressed={d === value}
						onclick={() => pick(() => (value = d))}
					>
						{d}
					</Button>
				{/each}
			</div>
		{/snippet}
	</Picker>
	<input type="hidden" name="dayOfMonth" {value} />
{:else}
	<label class="flex min-h-14 items-center gap-3 px-4 font-size-base" for="{labelId}-native">
		<span>{es.ui.dayOfMonth.label}</span>
		<input
			id="{labelId}-native"
			class="min-h-14 w-auto min-w-0 grow basis-16 rounded-none border-0 bg-transparent p-0 text-right"
			name="dayOfMonth"
			type="number"
			inputmode="numeric"
			min="1"
			max={MAX_DAY_OF_MONTH}
			{value}
			aria-invalid={error ? 'true' : undefined}
			aria-describedby={error ? errorId : undefined}
		/>
	</label>
{/if}
<FieldError message={error} id={errorId} inset />
