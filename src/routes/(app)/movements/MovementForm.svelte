<script lang="ts">
	import { DESCRIPTION_MAX_LENGTH } from '#lib/constants.ts';
	import { MIN_DAY } from '#lib/dates.ts';
	import { appear } from '#lib/motion.ts';
	import type { Currency } from '#lib/money.ts';
	import { es } from '#lib/copy/es.ts';
	import { categoriesFor, movementNeeds } from '#lib/movement.ts';
	import { savedMovement } from '#lib/toast-flags.ts';
	import { untrack, type ComponentProps } from 'svelte';
	import { resolve } from '$app/paths';
	import AccountForm, { type CreatedAccount } from '#lib/components/accounts/AccountForm.svelte';
	import AmountInput from '#lib/components/AmountInput.svelte';
	import NewCategoryScreen from '../categories/new/NewCategoryScreen.svelte';
	import CategoryPicker from '#lib/components/categories/CategoryPicker.svelte';
	import type { CreatedCategory } from '#lib/components/categories/CategoryForm.svelte';
	import FormScreen from '#lib/components/forms/FormScreen.svelte';
	import FormShell from '#lib/components/forms/FormShell.svelte';
	import CrossCurrencyRows from '#lib/components/movements/CrossCurrencyRows.svelte';
	import DatePicker from '#lib/components/pickers/DatePicker.svelte';
	import OptionPicker from '#lib/components/pickers/OptionPicker.svelte';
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

	type Picker = ComponentProps<typeof OptionPicker>['items'][number];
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
	let createOpen = $state(false);
	function categoryCreated(c: CreatedCategory) {
		created.push({
			id: c.id,
			name: c.name,
			icon: c.icon,
			color: c.color,
			kind: c.kind,
			archived: false
		});
		categoryId = c.id;
	}

	let createdAccounts = $state<AccountItem[]>([]);
	const allAccounts = $derived([...accounts, ...createdAccounts]);
	let accountOpen = $state(false);
	// Which account row the new account fills.
	let accountFor: 'origin' | 'destination' = 'origin';
	function openAccount(target: 'origin' | 'destination') {
		accountFor = target;
		accountOpen = true;
	}
	function accountCreated(id: string, a: CreatedAccount) {
		createdAccounts.push({
			id,
			name: a.name,
			icon: a.icon,
			color: a.color,
			currency: a.currency,
			archived: false
		});
		if (accountFor === 'destination') destinationId = id;
		else accountId = id;
		accountOpen = false;
	}

	const isTransfer = $derived(type === 'transfer');

	/** The origin picks `id`; a destination that is now the same account is cleared. */
	function pickOrigin(id: string) {
		accountId = id;
		if (destinationId === id) destinationId = '';
	}

	// A category already saved on this movement stays pickable.
	const pickableCategories = $derived(
		isTransfer ? allCategories : categoriesFor(allCategories, type, savedCategoryId)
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

{#snippet addAccount(target: 'origin' | 'destination', close?: () => void)}
	<Row
		item={false}
		title={es.accounts.new}
		glyph={{ icon: 'plus' }}
		onclick={() => {
			close?.();
			openAccount(target);
		}}
	/>
{/snippet}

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
			{#if shown.type}<p class="error" role="alert" in:appear>{shown.type}</p>{/if}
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
					<CategoryPicker
						items={pickableCategories}
						kind={type}
						bind:value={() => category, (v) => (categoryId = v)}
						error={shown.categoryId}
						errorId="category-error"
						oncreate={() => (createOpen = true)}
					/>
				</li>
			{/if}

			<li class:bad={shown.accountId}>
				<OptionPicker
					name="accountId"
					icon="wallet"
					legend={isTransfer ? es.movements.from : es.ui.account}
					title={isTransfer ? es.movements.from : es.ui.account}
					items={accountItems}
					bind:value={() => accountId, pickOrigin}
					placeholder={es.movements.choose}
					error={shown.accountId}
					errorId="account-error"
				>
					{#snippet empty()}
						<p class="hint">{es.accounts.noAccounts}</p>
						{@render addAccount('origin')}
					{/snippet}
					{#snippet extra(close)}
						<div class="extra"><Group>{@render addAccount('origin', close)}</Group></div>
					{/snippet}
				</OptionPicker>
			</li>

			{#if isTransfer}
				<li class:bad={shown.destinationAccountId}>
					<OptionPicker
						name="destinationAccountId"
						icon="wallet"
						legend={es.movements.to}
						title={es.movements.to}
						items={accountItems}
						bind:value={destinationId}
						excludeId={accountId}
						placeholder={es.movements.choose}
						error={shown.destinationAccountId}
						errorId="destination-error"
					>
						{#snippet empty()}
							<p class="hint">{es.movements.needOtherAccount}</p>
							{@render addAccount('destination')}
						{/snippet}
						{#snippet extra(close)}
							<div class="extra"><Group>{@render addAccount('destination', close)}</Group></div>
						{/snippet}
					</OptionPicker>
				</li>

				{#if needs.rate}
					<CrossCurrencyRows
						{rate}
						rateCents={parseAmount(rate)}
						onsave={async (next) => {
							rate = next;
							return null;
						}}
						required
						error={shown.exchangeRate}
						errorId="rate-error"
						converted={converted !== null && destCurrency
							? { cents: converted, currency: destCurrency }
							: null}
					>
						{#snippet hidden()}<input type="hidden" name="exchangeRate" value={rate} />{/snippet}
					</CrossCurrencyRows>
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
						legend={es.movements.pagoFijo[type === 'income' ? 'income' : 'outcome']}
						title={es.movements.pagoFijo[type === 'income' ? 'income' : 'outcome']}
						items={ruleItems}
						bind:value={recurringId}
						placeholder={es.movements.none}
						error={shown.recurringId}
						errorId="rule-error"
					>
						{#snippet empty()}<p class="hint">{es.movements.noOptions}</p>{/snippet}
					</OptionPicker>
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

<NewCategoryScreen
	bind:open={createOpen}
	defaultKind={type === 'income' ? 'income' : 'outcome'}
	oncreated={categoryCreated}
/>

<FormScreen title={es.accounts.new} bind:open={accountOpen} onclose={() => (accountOpen = false)}>
	<!-- Rendered only while open, so every opening starts blank. -->
	{#if accountOpen}
		<AccountForm initial={{}} onsaved={accountCreated} />
	{/if}
</FormScreen>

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

	.extra {
		margin-top: var(--space-4);
	}

	.hint {
		padding: var(--space-3) var(--space-4);
		color: var(--text-muted);
		font-size: var(--font-size-sm);
	}

	.error {
		color: var(--negative);
		font-size: var(--font-size-sm);
	}
</style>
