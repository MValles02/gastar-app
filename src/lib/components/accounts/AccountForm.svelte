<script module lang="ts">
	import type { AccountIconKey, SwatchKey } from '#lib/appearance.ts';
	import type { Currency } from '#lib/money.ts';

	/** The account a drawer save created, for a form stacked over another to list and select. */
	export type CreatedAccount = {
		id: string;
		name: string;
		currency: Currency;
		icon: AccountIconKey;
		color: SwatchKey;
	};
</script>

<script lang="ts">
	import { createdId } from '#lib/toast-flags.ts';
	import { CURRENCIES, CURRENCY_SYMBOL, DEFAULT_CURRENCY, toCurrency } from '#lib/money.ts';
	import { untrack } from 'svelte';
	import { resolve } from '$app/paths';
	import { ACCOUNT_ICONS } from '#lib/appearance.ts';
	import { es } from '#lib/copy/es.ts';
	import Field from '#lib/components/base/Field.svelte';
	import Group from '#lib/components/base/Group.svelte';
	import FormShell from '#lib/components/forms/FormShell.svelte';
	import GlyphNameHead from '#lib/components/GlyphNameHead.svelte';
	import Segmented from '#lib/components/base/Segmented.svelte';

	type Values = Partial<
		Record<'name' | 'currency' | 'initialBalance' | 'icon' | 'color', string | null>
	>;
	type Errors = Partial<Record<keyof Values, string>>;

	/**
	 * The account form, in a drawer: create (posts to /accounts/new, Crear cuenta) or, with `edit`,
	 * the stored account's (posts to `action`, Guardar; its currency is locked). Waits for a name and
	 * reports the result instead of navigating.
	 */
	let {
		initial,
		action = resolve('accounts/new'),
		edit = false,
		onsaved
	}: {
		initial: Values;
		action?: string;
		edit?: boolean;
		/** The save succeeded; `id` is the new account's. */
		onsaved?: (id: string, account: CreatedAccount) => void;
	} = $props();

	const currencyOptions = CURRENCIES.map((value) => ({
		value,
		label: es.accounts.currency[value]
	}));

	let name = $state(untrack(() => initial.name ?? ''));
	let initialBalance = $state(untrack(() => initial.initialBalance ?? ''));
	let currency = $state(untrack(() => initial.currency || DEFAULT_CURRENCY));
	let icon = $state(untrack(() => (initial.icon ?? 'wallet') as AccountIconKey));
	let color = $state(untrack(() => (initial.color ?? 'green') as SwatchKey));

	// Errors from the drawer's post.
	let shown = $state<Errors>({});
</script>

<FormShell
	{action}
	onfailure={(data: { errors?: Errors }) => (shown = data.errors ?? {})}
	onsaved={onsaved &&
		((location) => {
			const id = createdId(location);
			onsaved(id, { id, name: name.trim(), currency: toCurrency(currency), icon, color });
		})}
	cancel={false}
	submitLabel={edit ? es.ui.save : es.accounts.create}
	canSave={!!name.trim()}
>
	<div class="field">
		<span id="currency-label" class="visually-hidden">{es.ui.currency}</span>
		<Segmented
			name="currency"
			options={currencyOptions}
			bind:value={currency}
			labelledby="currency-label"
			disabled={edit}
		/>
	</div>
	{#if shown.currency}<p class="error" role="alert">{shown.currency}</p>{/if}

	<Group outlineErrors>
		<GlyphNameHead
			bind:name
			bind:icon
			bind:color
			icons={ACCOUNT_ICONS}
			invalid={!!shown.name}
			describedby={shown.name ? 'name-error' : undefined}
		/>
		<li class:bad={shown.initialBalance}>
			<Field
				icon="coins"
				id="initialBalance"
				name="initialBalance"
				label={es.accounts.initialBalance}
				inputmode="decimal"
				amount
				prefix={CURRENCY_SYMBOL[toCurrency(currency)]}
				placeholder="0"
				bind:value={initialBalance}
				error={shown.initialBalance}
				errorId="balance-error"
			/>
		</li>
	</Group>
	{#if shown.name}<p class="error" id="name-error" role="alert">{shown.name}</p>{/if}
	{#if shown.icon}<p class="error" role="alert">{shown.icon}</p>{/if}
	{#if shown.color}<p class="error" role="alert">{shown.color}</p>{/if}
</FormShell>

<style>
	.field {
		display: flex;
		flex-direction: column;
		gap: var(--space-1);
	}

	.error {
		color: var(--negative);
		font-size: var(--font-size-sm);
	}
</style>
