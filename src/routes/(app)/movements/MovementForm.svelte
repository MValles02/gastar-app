<script lang="ts">
	import { DESCRIPTION_MAX_LENGTH } from '#lib/constants.ts';
	import { MIN_DAY } from '#lib/dates.ts';
	import type { Currency } from '#lib/money.ts';
	import { es } from '#lib/copy/es.ts';
	import { categoryOptions, movementNeeds } from '#lib/movement.ts';
	import { savedMovement } from '#lib/toast-flags.ts';
	import { untrack } from 'svelte';
	import { resolve } from '$app/paths';
	import AmountInput from '#lib/components/AmountInput.svelte';
	import CreateInPlace from '#lib/components/forms/CreateInPlace.svelte';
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
	import {
		convertInput,
		CURRENCY_LABEL,
		isPositiveAmount,
		isValidRate,
		parseAmount
	} from '#lib/money.ts';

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
	type AccountItem = Picker & { currency: Currency; balance?: number };

	/**
	 * The movement form, in a drawer: create (posts to /movements/new) or, with `edit`, a stored
	 * movement's (posts to `action`, with its fixed-payment link). Guardar waits for amount and
	 * description, checks every row on press and reports the result instead of navigating.
	 */
	let {
		initial,
		accounts,
		categories,
		action = resolve('movements/new'),
		edit = false,
		rules = [],
		recurringId: initialRule = '',
		returnTo,
		repeatable = false,
		repeatChecked = false,
		onsaved
	}: {
		initial: Record<Fields, string>;
		accounts: AccountItem[];
		categories: (Picker & { kind: string | null; uses?: number })[];
		action?: string;
		edit?: boolean;
		/** Edit: the fixed payments of the stored type and currency the movement can link to. */
		rules?: Picker[];
		/** Edit: the fixed payment it is linked to ('' for none). */
		recurringId?: string;
		/** Where saving returns to (validated by the action); none keeps the user on the form. */
		returnTo?: string | null;
		/** Offer "Repetir todos los meses" (new incomes and outcomes only). */
		repeatable?: boolean;
		/** Initial state of the "Repetir todos los meses" switch (kept when the form is shown again with errors). */
		repeatChecked?: boolean;
		/** Drawer: the save succeeded; ids come from the action's redirect flags. */
		onsaved?: (saved: { id: string; ruleId: string | null }) => void;
	} = $props();

	const typeOptions = [
		{ value: 'outcome', label: es.movements.types.outcome },
		{ value: 'income', label: es.movements.types.income },
		{ value: 'transfer', label: es.movements.types.transfer }
	];

	const AMOUNT_TONE = {
		outcome: 'expense',
		income: 'income',
		transfer: 'transfer'
	} as const;

	let type = $state(untrack(() => initial.type || 'outcome'));
	let accountId = $state(untrack(() => initial.accountId));
	let destinationId = $state(untrack(() => initial.destinationAccountId));
	let categoryId = $state(untrack(() => initial.categoryId));
	let occurredAt = $state(untrack(() => initial.occurredAt));
	let amount = $state(untrack(() => initial.amount));
	let description = $state(untrack(() => initial.description));
	let rate = $state(untrack(() => initial.exchangeRate));
	let recurringId = $state(untrack(() => initialRule));
	const savedCategoryId = untrack(() => initial.categoryId);

	// Categories and accounts created from the drawer, listed after the server's ones. Nothing is
	// refreshed while this form is open, so everything typed here stays.
	let created = $state<(Picker & { kind: string | null; uses?: number })[]>([]);
	const allCategories = $derived([...categories, ...created]);
	let createdAccounts = $state<AccountItem[]>([]);
	const allAccounts = $derived([...accounts, ...createdAccounts]);
	let create: CreateInPlace;
	const newCategory = {
		label: es.categories.new,
		onclick: () =>
			create.category((c) => {
				created.push(c);
				categoryId = c.id;
			})
	};
	/** "Nueva cuenta" from the origin or the destination row: the new account fills that row. */
	const newAccount = (set: (id: string) => void) => ({
		label: es.accounts.new,
		onclick: () =>
			create.account((a) => {
				createdAccounts.push(a);
				set(a.id);
			})
	});

	const isTransfer = $derived(type === 'transfer');

	/** The origin picks `id`; a destination that is now the same account is cleared. */
	function pickOrigin(id: string) {
		accountId = id;
		if (destinationId === id) destinationId = '';
	}

	// A category already saved on this movement stays pickable.
	const pickableCategories = $derived(
		isTransfer ? allCategories : categoryOptions(allCategories, type, savedCategoryId)
	);
	// A category the type rules out is not posted (picking the type back brings it back).
	const category = $derived(pickableCategories.some((c) => c.id === categoryId) ? categoryId : '');

	const values = $derived<Record<Fields, string>>({
		type,
		amount,
		description,
		accountId,
		destinationAccountId: destinationId,
		exchangeRate: rate,
		categoryId: category,
		occurredAt
	});
	// Errors found before posting or in the action's answer, with the values they were found on: a
	// row's error shows until that row gets a different value.
	let failed = $state<{ errors: Errors; on: Record<Fields, string> }>({
		errors: {},
		on: untrack(() => initial)
	});
	const fail = (errors: Errors) => (failed = { errors, on: { ...values } });
	const shown = $derived<Errors>(
		Object.fromEntries(
			Object.entries(failed.errors).filter(([k]) => values[k as Fields] === failed.on[k as Fields])
		)
	);

	// The account rows show the currency written out under the name.
	const accountItems = $derived(
		allAccounts.map((a) => ({ ...a, meta: CURRENCY_LABEL[a.currency] }))
	);

	const originCurrency = $derived(allAccounts.find((a) => a.id === accountId)?.currency);
	const destCurrency = $derived(allAccounts.find((a) => a.id === destinationId)?.currency);
	const needs = $derived(
		movementNeeds(type, { origin: originCurrency, destination: destCurrency })
	);

	// Edit: the fixed payments on offer are the stored type's and currency's.
	const initialCurrency = untrack(() => accounts.find((a) => a.id === initial.accountId)?.currency);
	const canLink = $derived(
		edit && type !== 'transfer' && type === initial.type && originCurrency === initialCurrency
	);
	const ruleItems = $derived([
		{ id: '', name: es.movements.none, icon: 'categories' as const, color: null },
		...rules
	]);

	const converted = $derived(
		needs.rate && originCurrency && destCurrency
			? convertInput(amount, rate, originCurrency, destCurrency)
			: null
	);

	// Drawer: Guardar waits for the two fields every movement needs; the rest is checked on press.
	const canSave = $derived(isPositiveAmount(amount) && description.trim() !== '');

	/** Drawer: posts only once every row has a value (same fields and messages as the server). */
	function validate() {
		const e: Errors = {};
		if (!accountId) e.accountId = es.movements.errors.account;
		if (needs.destination) {
			if (!destinationId) e.destinationAccountId = es.movements.errors.destination;
			if (needs.rate && !isValidRate(parseAmount(rate))) e.exchangeRate = es.movements.errors.rate;
		} else if (needs.category && !category) e.categoryId = es.movements.errors.category;
		if (Object.keys(e).length === 0) return true;
		fail(e);
		return false;
	}

	function saved(location: string) {
		const sp = new URL(location, window.location.href).searchParams;
		const back = savedMovement(sp, 'movementSaved');
		onsaved?.({ id: back.id ?? savedMovement(sp, 'saved').id ?? '', ruleId: back.ruleId });
	}
</script>

<FormShell
	{action}
	{validate}
	onfailure={(data: { errors?: Errors }) => fail(data.errors ?? {})}
	onsaved={onsaved && saved}
	errorToast={es.movements.toasts.saveFailed}
	cancel={false}
	{canSave}
	scroll={edit ? false : 'drawer'}
>
	<div class="fields">
		{#if returnTo}<input type="hidden" name="returnTo" value={returnTo} />{/if}

		<div class="field">
			<span id="type-label" class="visually-hidden">{es.ui.type}</span>
			<Segmented name="type" options={typeOptions} bind:value={type} labelledby="type-label" />
			<FieldError message={shown.type} />
		</div>

		<AmountInput
			bind:value={amount}
			currency={originCurrency}
			error={shown.amount}
			autofocus={!edit}
			tone={AMOUNT_TONE[type as keyof typeof AMOUNT_TONE]}
		/>

		<Group outlineErrors>
			<li class:bad={shown.description}>
				<Field
					icon="pencil"
					id="description"
					name="description"
					label={es.movements.description}
					bind:value={description}
					maxlength={DESCRIPTION_MAX_LENGTH}
					required
					error={shown.description}
					errorId="description-error"
				/>
			</li>
			{#if !isTransfer}
				<li class:bad={shown.categoryId}>
					<OptionPicker
						name="categoryId"
						icon="tag"
						legend={es.ui.category}
						title={es.ui.pickCategory}
						items={pickableCategories}
						bind:value={() => category, (v) => (categoryId = v)}
						placeholder={es.movements.choose}
						empty={es.ui.noCategories}
						search
						create={newCategory}
						error={shown.categoryId}
						errorId="category-error"
					/>
				</li>
			{/if}

			<li class:bad={shown.accountId}>
				<OptionPicker
					name="accountId"
					icon="wallet"
					legend={isTransfer ? es.movements.from : es.ui.account}
					items={accountItems}
					bind:value={() => accountId, pickOrigin}
					placeholder={es.movements.choose}
					empty={es.accounts.noAccounts}
					create={newAccount(pickOrigin)}
					error={shown.accountId}
					errorId="account-error"
				/>
			</li>

			{#if isTransfer}
				<li class:bad={shown.destinationAccountId}>
					<OptionPicker
						name="destinationAccountId"
						icon="wallet"
						legend={es.movements.to}
						items={accountItems}
						bind:value={destinationId}
						excludeId={accountId}
						placeholder={es.movements.choose}
						empty={es.movements.needOtherAccount}
						create={newAccount((id) => (destinationId = id))}
						error={shown.destinationAccountId}
						errorId="destination-error"
					/>
				</li>

				{#if needs.rate}
					<CrossCurrencyRows
						bind:rate
						error={shown.exchangeRate}
						converted={converted !== null && destCurrency
							? { cents: converted, currency: destCurrency }
							: null}
					/>
				{/if}
			{/if}

			<li class:bad={shown.occurredAt}>
				<DatePicker
					presets
					name="occurredAt"
					label={es.movements.date}
					min={MIN_DAY}
					bind:value={occurredAt}
					error={shown.occurredAt}
					errorId="date-error"
				/>
			</li>

			{#if canLink}
				<li class:bad={shown.recurringId}>
					<OptionPicker
						name="recurringId"
						icon="repeat"
						legend={es.ui.fixed[type === 'income' ? 'income' : 'outcome']}
						items={ruleItems}
						bind:value={recurringId}
						placeholder={es.movements.none}
						empty={es.ui.noOptions}
						error={shown.recurringId}
						errorId="rule-error"
					/>
				</li>
			{/if}

			{#if repeatable && !isTransfer}
				<li>
					<Row
						item={false}
						title={es.movements.repeat}
						glyph={{ icon: 'repeat', tone: 'neutral' }}
						labelFor="repeat"
					>
						{#snippet trailing()}
							<Toggle id="repeat" name="repeat" checked={repeatChecked} />
						{/snippet}
					</Row>
				</li>
			{/if}
		</Group>
	</div>
</FormShell>

<CreateInPlace kind={type} bind:this={create} />

<style>
	.fields {
		display: flex;
		flex-direction: column;
		gap: var(--space-5);
	}

	/* The page dims the fields while saving (the drawer dims its scroll area). */
	:global(form.submitting) > .fields {
		opacity: 0.55;
	}

	.field {
		display: flex;
		flex-direction: column;
		gap: var(--space-1);
	}
</style>
