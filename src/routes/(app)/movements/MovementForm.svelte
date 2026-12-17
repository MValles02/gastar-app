<script lang="ts">
	import { DESCRIPTION_MAX_LENGTH } from '#lib/constants.ts';
	import { MIN_DAY } from '#lib/dates.ts';
	import type { Currency } from '#lib/money.ts';
	import { es } from '#lib/copy/es.ts';
	import { categoryOptions, movementNeeds } from '#lib/movement.ts';
	import { createdId } from '#lib/toast-flags.ts';
	import { untrack } from 'svelte';
	import { resolve } from '$app/paths';
	import AmountInput from '#lib/components/AmountInput.svelte';
	import CreateInPlace, { Created } from '#lib/components/forms/CreateInPlace.svelte';
	import FormShell from '#lib/components/forms/FormShell.svelte';
	import CrossCurrencyRows from '#lib/components/movements/CrossCurrencyRows.svelte';
	import DatePicker from '#lib/components/pickers/DatePicker.svelte';
	import OptionPicker, {
		type PickerItem as Picker
	} from '#lib/components/pickers/OptionPicker.svelte';
	import FieldError from '#lib/components/base/FieldError.svelte';
	import Group from '#lib/components/base/Group.svelte';
	import Row from '#lib/components/base/Row.svelte';
	import Toggle from '#lib/components/base/Toggle.svelte';
	import Segmented from '#lib/components/base/Segmented.svelte';
	import Field from '#lib/components/base/Field.svelte';
	import { CURRENCY_LABEL, isPositiveAmount, isValidRate, parseAmount } from '#lib/money.ts';

	type Fields =
		| 'type'
		| 'amount'
		| 'description'
		| 'accountId'
		| 'destinationAccountId'
		| 'exchangeRate'
		| 'categoryId'
		| 'occurredAt';
	type Errors = Partial<Record<Fields | 'recurringId', string>>;

	/**
	 * The movement form, in a drawer: create (posts to /movements/new, with "Repetir todos los
	 * meses") or, with `edit`, a stored movement's (posts to `action`, with its fixed-payment link).
	 * Guardar waits for amount and description, checks every row on press and reports the result
	 * instead of navigating.
	 */
	let {
		initial,
		accounts,
		categories,
		action = resolve('movements/new'),
		edit = false,
		rules = [],
		recurringId = '',
		onsaved
	}: {
		initial: Record<Fields, string>;
		accounts: (Picker & { currency: Currency })[];
		categories: (Picker & { kind: string | null })[];
		action?: string;
		edit?: boolean;
		/** Edit: the fixed payments of the stored type and currency the movement can link to. */
		rules?: Picker[];
		/** Edit: the fixed payment it is linked to ('' for none). */
		recurringId?: string;
		/** Create: the save succeeded; the new movement's id comes from the action's redirect. */
		onsaved?: (id: string) => void;
	} = $props();

	const typeOptions = Object.entries(es.movements.types).map(([value, label]) => ({
		value,
		label
	}));

	// The rows' values; `posted` is what Guardar sends.
	const v = $state(untrack(() => ({ ...initial, type: initial.type || 'outcome', recurringId })));
	const isTransfer = $derived(v.type === 'transfer');

	const created = new Created();
	const allAccounts = $derived([...accounts, ...created.accounts]);
	// The account rows show the currency written out under the name.
	const accountItems = $derived(
		allAccounts.map((a) => ({ ...a, meta: CURRENCY_LABEL[a.currency] }))
	);
	const currencyOf = (id: string) => allAccounts.find((a) => a.id === id)?.currency;
	const originCurrency = $derived(currencyOf(v.accountId));
	const destCurrency = $derived(currencyOf(v.destinationAccountId));
	const needs = $derived(
		movementNeeds(v.type, { origin: originCurrency, destination: destCurrency })
	);

	/** The origin picks `id`; a destination that is now the same account is cleared. */
	function pickOrigin(id: string) {
		v.accountId = id;
		if (v.destinationAccountId === id) v.destinationAccountId = '';
	}

	// A category already saved on this movement stays pickable.
	const allCategories = $derived([...categories, ...created.categories]);
	const pickableCategories = $derived(
		isTransfer ? allCategories : categoryOptions(allCategories, v.type, initial.categoryId)
	);
	// A category the type rules out is not posted (picking the type back brings it back).
	const category = $derived(
		pickableCategories.some((c) => c.id === v.categoryId) ? v.categoryId : ''
	);
	const posted = $derived<Record<Fields, string>>({ ...v, categoryId: category });

	// Errors found before posting or in the action's answer, with the values they were found on: a
	// row's error shows until that row gets a different value.
	let failed = $state<{ errors: Errors; on: Record<Fields, string> }>({
		errors: {},
		on: untrack(() => initial)
	});
	const fail = (errors: Errors) => (failed = { errors, on: { ...posted } });
	const shown = $derived<Errors>(
		Object.fromEntries(
			Object.entries(failed.errors).filter(([k]) => posted[k as Fields] === failed.on[k as Fields])
		)
	);

	// Edit: the fixed payments on offer are the stored type's and currency's.
	const initialCurrency = untrack(() => accounts.find((a) => a.id === initial.accountId)?.currency);
	const canLink = $derived(
		edit && !isTransfer && v.type === initial.type && originCurrency === initialCurrency
	);

	/** Drawer: posts only once every row has a value (same fields and messages as the server). */
	function validate() {
		const e: Errors = {};
		if (!v.accountId) e.accountId = es.movements.errors.account;
		if (needs.destination) {
			if (!v.destinationAccountId) e.destinationAccountId = es.movements.errors.destination;
			if (needs.rate && !isValidRate(parseAmount(v.exchangeRate)))
				e.exchangeRate = es.movements.errors.rate;
		} else if (needs.category && !category) e.categoryId = es.movements.errors.category;
		if (Object.keys(e).length === 0) return true;
		fail(e);
		return false;
	}
</script>

<FormShell
	{action}
	{validate}
	onfailure={(data: { errors?: Errors }) => fail(data.errors ?? {})}
	onsaved={onsaved && ((location: string) => onsaved(createdId(location)))}
	errorToast={es.movements.toasts.saveFailed}
	canSave={isPositiveAmount(v.amount) && v.description.trim() !== ''}
	scroll={edit ? false : 'drawer'}
>
	<!-- The page dims the fields while saving (the drawer dims its scroll area). -->
	<div class="flex flex-col gap-6 [form.submitting>&]:opacity-55">
		<div class="flex flex-col gap-1">
			<span id="type-label" class="sr-only">{es.ui.type}</span>
			<Segmented name="type" options={typeOptions} bind:value={v.type} labelledby="type-label" />
			<FieldError message={shown.type} />
		</div>

		<AmountInput
			bind:value={v.amount}
			currency={originCurrency}
			error={shown.amount}
			autofocus={!edit}
			tone={isTransfer ? 'transfer' : v.type === 'income' ? 'income' : 'expense'}
		/>

		<Group outlineErrors>
			<li data-invalid={!!shown.description || undefined}>
				<Field
					icon="pencil"
					id="description"
					name="description"
					label={es.movements.description}
					bind:value={v.description}
					maxlength={DESCRIPTION_MAX_LENGTH}
					required
					error={shown.description}
					errorId="description-error"
				/>
			</li>
			{#if !isTransfer}
				<li data-invalid={!!shown.categoryId || undefined}>
					<OptionPicker
						name="categoryId"
						icon="tag"
						legend={es.ui.category}
						title={es.ui.pickCategory}
						items={pickableCategories}
						bind:value={() => category, (id) => (v.categoryId = id)}
						placeholder={es.movements.choose}
						empty={es.ui.noCategories}
						search
						create={created.category((c) => (v.categoryId = c.id))}
						error={shown.categoryId}
						errorId="category-error"
					/>
				</li>
			{/if}

			<li data-invalid={!!shown.accountId || undefined}>
				<OptionPicker
					name="accountId"
					icon="wallet"
					legend={isTransfer ? es.movements.from : es.ui.account}
					items={accountItems}
					bind:value={() => v.accountId, pickOrigin}
					placeholder={es.movements.choose}
					empty={es.accounts.noAccounts}
					create={created.account((a) => pickOrigin(a.id))}
					error={shown.accountId}
					errorId="account-error"
				/>
			</li>

			{#if isTransfer}
				<li data-invalid={!!shown.destinationAccountId || undefined}>
					<OptionPicker
						name="destinationAccountId"
						icon="wallet"
						legend={es.movements.to}
						items={accountItems}
						bind:value={v.destinationAccountId}
						excludeId={v.accountId}
						placeholder={es.movements.choose}
						empty={es.movements.needOtherAccount}
						create={created.account((a) => (v.destinationAccountId = a.id))}
						error={shown.destinationAccountId}
						errorId="destination-error"
					/>
				</li>

				{#if needs.rate && originCurrency && destCurrency}
					<CrossCurrencyRows
						bind:rate={v.exchangeRate}
						error={shown.exchangeRate}
						amount={v.amount}
						from={originCurrency}
						to={destCurrency}
					/>
				{/if}
			{/if}

			<li data-invalid={!!shown.occurredAt || undefined}>
				<DatePicker
					presets
					name="occurredAt"
					label={es.movements.date}
					min={MIN_DAY}
					bind:value={v.occurredAt}
					error={shown.occurredAt}
					errorId="date-error"
				/>
			</li>

			{#if canLink}
				<li data-invalid={!!shown.recurringId || undefined}>
					<OptionPicker
						name="recurringId"
						icon="repeat"
						legend={es.ui.fixed[v.type === 'income' ? 'income' : 'outcome']}
						items={[{ id: '', name: es.movements.none, icon: 'categories', color: null }, ...rules]}
						bind:value={v.recurringId}
						placeholder={es.movements.none}
						empty={es.ui.noOptions}
						error={shown.recurringId}
						errorId="rule-error"
					/>
				</li>
			{:else if !edit && !isTransfer}
				{#snippet toggle()}<Toggle id="repeat" name="repeat" />{/snippet}
				<li>
					<Row
						item={false}
						title={es.movements.repeat}
						glyph={{ icon: 'repeat', tone: 'neutral' }}
						labelFor="repeat"
						trailing={toggle}
					/>
				</li>
			{/if}
		</Group>
	</div>
</FormShell>

<CreateInPlace kind={v.type} {created} />
