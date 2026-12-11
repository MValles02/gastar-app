<script lang="ts">
	import { untrack } from 'svelte';
	import { resolve } from '$app/paths';
	import AmountInput from '#lib/components/AmountInput.svelte';
	import DayOfMonthPicker from '#lib/components/pickers/DayOfMonthPicker.svelte';
	import CreateInPlace from '#lib/components/forms/CreateInPlace.svelte';
	import FormShell from '#lib/components/forms/FormShell.svelte';
	import Field from '#lib/components/base/Field.svelte';
	import FieldError from '#lib/components/base/FieldError.svelte';
	import Group from '#lib/components/base/Group.svelte';
	import Row from '#lib/components/base/Row.svelte';
	import { DESCRIPTION_MAX_LENGTH } from '#lib/constants.ts';
	import { es } from '#lib/copy/es.ts';
	import OptionPicker, {
		type PickerItem as Picker
	} from '#lib/components/pickers/OptionPicker.svelte';
	import Segmented from '#lib/components/base/Segmented.svelte';
	import { isPositiveAmount, toCurrency } from '#lib/money.ts';
	import { categoryOptions } from '#lib/movement.ts';

	type Fields = 'type' | 'description' | 'amount' | 'accountId' | 'categoryId' | 'dayOfMonth';
	type Errors = Partial<Record<Fields, string>>;

	/**
	 * The fixed payment / income form, in a drawer: create (posts to /plan/recurring/new) or, with
	 * `edit`, a stored rule's (posts to `action`; its type is locked and its last installment shows
	 * read-only). Guardar waits for amount and description and reports the result instead of navigating.
	 */
	let {
		initial,
		accounts,
		categories,
		type: initialType,
		action = resolve('plan/recurring/new'),
		edit = false,
		endsMonthLabel = null
	}: {
		initial: Record<Fields, string>;
		accounts: Picker[];
		categories: (Picker & { kind: string | null })[];
		/** `income` or `outcome`: where the Pago / Ingreso switch starts. */
		type: string;
		action?: string;
		edit?: boolean;
		/** Edit: the month of an installment plan's last payment. */
		endsMonthLabel?: string | null;
	} = $props();

	const typeOptions = [
		{ value: 'outcome', label: es.plan.recurring.typeOutcome },
		{ value: 'income', label: es.plan.recurring.typeIncome }
	];

	let type = $state(untrack(() => initialType));
	let accountId = $state(untrack(() => initial.accountId));
	let amount = $state(untrack(() => initial.amount));
	let description = $state(untrack(() => initial.description));
	let day = $state(untrack(() => initial.dayOfMonth));
	let categoryId = $state(untrack(() => initial.categoryId));

	// Errors from the drawer's post.
	let shown = $state<Errors>({});

	// Categories and accounts created from the drawer, listed after the server's ones. Nothing is
	// refreshed while this form is open, so everything typed here stays.
	let createdCategories = $state<(Picker & { kind: string | null })[]>([]);
	let createdAccounts = $state<Picker[]>([]);
	const allAccounts = $derived([...accounts, ...createdAccounts]);
	let create: CreateInPlace;

	// The rule's own saved category stays pickable.
	const savedCategoryId = untrack(() => initial.categoryId);
	const pickableCategories = $derived(
		categoryOptions([...categories, ...createdCategories], type, savedCategoryId)
	);
	// A category the type rules out is not posted (picking the type back brings it back).
	const category = $derived(pickableCategories.some((c) => c.id === categoryId) ? categoryId : '');

	const currency = $derived.by(() => {
		const meta = allAccounts.find((a) => a.id === accountId)?.meta;
		return meta === undefined ? undefined : toCurrency(meta);
	});
</script>

<FormShell
	{action}
	onfailure={(data: { errors?: Errors }) => (shown = data.errors ?? {})}
	canSave={isPositiveAmount(amount) && description.trim() !== ''}
	cancel={false}
	scroll={edit ? false : 'drawer'}
>
	<div class="fields">
		<div class="field">
			<span id="rtype-label" class="visually-hidden">{es.ui.type}</span>
			<Segmented
				name="type"
				options={typeOptions}
				bind:value={type}
				labelledby="rtype-label"
				disabled={edit}
			/>
			<FieldError message={shown.type} />
		</div>

		<AmountInput
			bind:value={amount}
			{currency}
			error={shown.amount}
			id="ramount"
			autofocus={!edit}
			tone={type === 'income' ? 'income' : 'expense'}
		/>

		<Group outlineErrors>
			<li class:bad={shown.description}>
				<Field
					icon="pencil"
					id="rdescription"
					name="description"
					label={es.movements.description}
					bind:value={description}
					maxlength={DESCRIPTION_MAX_LENGTH}
					required
					error={shown.description}
				/>
			</li>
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
					create={{
						label: es.categories.new,
						onclick: () =>
							create.category((c) => {
								createdCategories.push(c);
								categoryId = c.id;
							})
					}}
					error={shown.categoryId}
					errorId="rcategory-error"
				/>
			</li>
			<li class:bad={shown.accountId}>
				<OptionPicker
					name="accountId"
					icon="wallet"
					legend={es.ui.account}
					items={allAccounts}
					bind:value={accountId}
					placeholder={es.movements.choose}
					empty={es.plan.recurring.noAccounts}
					create={{
						label: es.accounts.new,
						onclick: () =>
							create.account((a) => {
								createdAccounts.push({ ...a, meta: a.currency });
								accountId = a.id;
							})
					}}
					error={shown.accountId}
					errorId="raccount-error"
				/>
			</li>
			<li class:bad={shown.dayOfMonth}>
				<DayOfMonthPicker bind:value={day} error={shown.dayOfMonth} />
			</li>
			{#if endsMonthLabel}
				<Row
					readonly
					title={es.plan.recurring.lastInstallment}
					glyph={{ icon: 'clock', tone: 'neutral' }}
				>
					{#snippet trailing()}{endsMonthLabel}{/snippet}
				</Row>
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

	.field {
		display: flex;
		flex-direction: column;
		gap: var(--space-1);
	}
</style>
