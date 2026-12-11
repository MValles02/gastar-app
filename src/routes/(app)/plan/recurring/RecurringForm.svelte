<script lang="ts">
	import { untrack, type ComponentProps } from 'svelte';
	import { resolve } from '$app/paths';
	import AccountForm, { type CreatedAccount } from '#lib/components/accounts/AccountForm.svelte';
	import AmountInput from '#lib/components/AmountInput.svelte';
	import type { CreatedCategory } from '#lib/components/categories/CategoryForm.svelte';
	import DayOfMonthPicker from '#lib/components/pickers/DayOfMonthPicker.svelte';
	import FormScreen from '#lib/components/forms/FormScreen.svelte';
	import FormShell from '#lib/components/forms/FormShell.svelte';
	import NewCategoryScreen from '../../categories/new/NewCategoryScreen.svelte';
	import Field from '#lib/components/base/Field.svelte';
	import Group from '#lib/components/base/Group.svelte';
	import Row from '#lib/components/base/Row.svelte';
	import { DESCRIPTION_MAX_LENGTH } from '#lib/constants.ts';
	import { es } from '#lib/copy/es.ts';
	import OptionPicker from '#lib/components/pickers/OptionPicker.svelte';
	import Segmented from '#lib/components/base/Segmented.svelte';
	import { isPositiveAmount, toCurrency } from '#lib/money.ts';
	import { categoriesFor } from '#lib/movement.ts';

	type Picker = ComponentProps<typeof OptionPicker>['items'][number];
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
	let categoryOpen = $state(false);
	let accountOpen = $state(false);
	const allAccounts = $derived([...accounts, ...createdAccounts]);

	function categoryCreated(c: CreatedCategory) {
		createdCategories.push({
			id: c.id,
			name: c.name,
			icon: c.icon,
			color: c.color,
			kind: c.kind,
			archived: false
		});
		categoryId = c.id;
	}

	function accountCreated(id: string, a: CreatedAccount) {
		createdAccounts.push({
			id,
			name: a.name,
			icon: a.icon,
			color: a.color,
			meta: a.currency,
			archived: false
		});
		accountId = id;
		accountOpen = false;
	}

	// The rule's own saved category stays pickable.
	const savedCategoryId = untrack(() => initial.categoryId);
	const pickableCategories = $derived(
		categoriesFor([...categories, ...createdCategories], type, savedCategoryId)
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
			{#if shown.type}<p class="error" role="alert">{shown.type}</p>{/if}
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
					title={es.plan.recurring.pickCategory}
					items={pickableCategories}
					bind:value={() => category, (v) => (categoryId = v)}
					placeholder={es.movements.choose}
					error={shown.categoryId}
					errorId="rcategory-error"
				>
					{#snippet empty()}
						<p class="hint">{es.plan.recurring.noCategories}</p>
						<Row
							item={false}
							title={es.categories.new}
							glyph={{ icon: 'plus' }}
							onclick={() => (categoryOpen = true)}
						/>
					{/snippet}
				</OptionPicker>
			</li>
			<li class:bad={shown.accountId}>
				<OptionPicker
					name="accountId"
					icon="wallet"
					legend={es.ui.account}
					title={es.plan.recurring.pickAccount}
					items={allAccounts}
					bind:value={accountId}
					placeholder={es.movements.choose}
					error={shown.accountId}
					errorId="raccount-error"
				>
					{#snippet empty()}
						<p class="hint">{es.plan.recurring.noAccounts}</p>
						<Row
							item={false}
							title={es.accounts.new}
							glyph={{ icon: 'plus' }}
							onclick={() => (accountOpen = true)}
						/>
					{/snippet}
				</OptionPicker>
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

<NewCategoryScreen
	bind:open={categoryOpen}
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

	.field {
		display: flex;
		flex-direction: column;
		gap: var(--space-1);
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
