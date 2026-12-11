<script lang="ts">
	import { untrack } from 'svelte';
	import { refreshAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Group from '#lib/components/base/Group.svelte';
	import AccountForm, { type CreatedAccount } from '#lib/components/accounts/AccountForm.svelte';
	import CategoryPicker from '#lib/components/categories/CategoryPicker.svelte';
	import type { CreatedCategory } from '#lib/components/categories/CategoryForm.svelte';
	import FormScreen from '#lib/components/forms/FormScreen.svelte';
	import FormShell from '#lib/components/forms/FormShell.svelte';
	import NewCategoryScreen from '../../categories/new/NewCategoryScreen.svelte';
	import Amount from '#lib/components/base/Amount.svelte';
	import Button from '#lib/components/base/Button.svelte';
	import OptionPicker from '#lib/components/pickers/OptionPicker.svelte';
	import Row from '#lib/components/base/Row.svelte';
	import Segmented from '#lib/components/base/Segmented.svelte';
	import TextField from '#lib/components/base/Field.svelte';
	import Toggle from '#lib/components/base/Toggle.svelte';
	import { DESCRIPTION_MAX_LENGTH } from '#lib/constants.ts';
	import { es } from '#lib/copy/es.ts';
	import { formatMoney } from '#lib/money.ts';
	import { categoriesFor } from '#lib/movement.ts';
	import { importDoneOf, type ImportDone } from '#lib/toast-flags.ts';
	import type { PageData } from './$types';

	/**
	 * Reviews one pending imported item in the drawer over the inbox (shallow route): it posts to the
	 * page's own actions and reports the outcome through `ondone`.
	 */
	let {
		data,
		ondone
	}: {
		data: PageData;
		/** The item was approved, discarded or was already reviewed. */
		ondone: (done: ImportDone) => void;
	} = $props();

	const t = es.imports.review;
	const item = $derived(data.item);
	const path = $derived(resolve(`imports/${item.id}`));

	// Errors of the drawer's own post.
	let errors = $state<Record<string, string | undefined>>({});
	const formError = $derived(errors.form ?? errors.accountId ?? errors.destinationAccountId);

	const typeOptions = $derived([
		item.isCredit ? { value: 'income', label: t.income } : { value: 'outcome', label: t.outcome },
		{ value: 'transfer', label: t.transfer }
	]);

	const initial = untrack(() => data.initial);
	let type = $state(initial.type);
	let description = $state(initial.description);
	let categoryId = $state(initial.categoryId);
	let counterId = $state(initial.counterAccountId);
	let recurringId = $state(initial.recurringId ?? '');
	let remember = $state(initial.remember === 'on');

	let submitting = $state(false);

	const isTransfer = $derived(type === 'transfer');

	// Categories and accounts created from the drawer, listed after the server's ones. Nothing is
	// refreshed while this form is open, so everything typed here stays.
	let createdCategories = $state<(typeof data.categories)[number][]>([]);
	let createdAccounts = $state<(typeof data.accounts)[number][]>([]);
	let categoryOpen = $state(false);
	let accountOpen = $state(false);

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
		accountOpen = false;
		// Only an account in the item's currency is a valid counter account.
		if (a.currency !== item.currency) return;
		createdAccounts.push({
			id,
			name: a.name,
			icon: a.icon,
			color: a.color,
			meta: a.currency,
			currency: a.currency,
			archived: false
		});
		counterId = id;
	}

	// An import item has no saved category to keep pickable.
	const allCategories = $derived([...data.categories, ...createdCategories]);
	const pickableCategories = $derived(
		isTransfer ? allCategories : categoriesFor(allCategories, type, null)
	);
	// A category the type rules out is not posted (picking the type back brings it back).
	const category = $derived(pickableCategories.some((c) => c.id === categoryId) ? categoryId : '');

	async function approved(location: string) {
		// refreshAll keeps the drawer's shallow-route state (invalidateAll would reset it).
		await refreshAll();
		ondone(importDoneOf(location));
	}
</script>

<div class="review">
	<div class="hero" role="region" aria-label={t.regionLabel}>
		<Amount
			as="p"
			size="hero"
			cents={item.amount}
			currency={item.currency}
			tone={item.isCredit ? 'income' : 'expense'}
		/>
		<p class="original">{t.original(item.dateLabel, item.rawDescription)}</p>
		{#if item.cuotas}
			<p class="original">
				{es.imports.inbox.cuotas(item.cuotas.n, formatMoney(item.cuotas.amount, item.currency))}
			</p>
		{/if}
	</div>

	<FormShell
		id="import-form"
		action="{path}?/approve"
		bar={false}
		onfailure={(d: { errors?: Record<string, string | undefined> }) => (errors = d.errors ?? {})}
		onsaved={approved}
		errorToast={t.approveFailed}
		bind:submitting
	>
		{#if item.cuotas}
			<input type="hidden" name="type" value="outcome" />
		{:else}
			<div class="field">
				<span id="type-label" class="visually-hidden">{t.type}</span>
				<Segmented name="type" options={typeOptions} bind:value={type} labelledby="type-label" />
				{#if errors.type}<p class="error" role="alert">{errors.type}</p>{/if}
			</div>
		{/if}

		<Group>
			<li class:bad={errors.description}>
				<TextField
					icon="pencil"
					id="description"
					name="description"
					label={t.description}
					bind:value={description}
					placeholder={t.add}
					maxlength={DESCRIPTION_MAX_LENGTH}
					required
					error={errors.description}
					errorId="description-error"
				/>
			</li>

			{#if isTransfer}
				<li class:bad={errors.counterAccountId}>
					<OptionPicker
						name="counterAccountId"
						icon="wallet"
						legend={item.isCredit ? t.origin : t.destination}
						title={item.isCredit ? t.pickOrigin : t.pickDestination}
						items={[...data.accounts, ...createdAccounts]}
						bind:value={counterId}
						placeholder={t.pick}
						error={errors.counterAccountId}
						errorId="counter-error"
					>
						{#snippet empty()}
							<p class="hint pad">
								{t.needAccount}
							</p>
							<Row
								item={false}
								title={es.accounts.new}
								glyph={{ icon: 'plus' }}
								onclick={() => (accountOpen = true)}
							/>
							{#if errors.counterAccountId}<p class="error pad" role="alert">
									{errors.counterAccountId}
								</p>{/if}
						{/snippet}
					</OptionPicker>
				</li>
			{:else}
				<li class:bad={errors.categoryId}>
					<CategoryPicker
						items={pickableCategories}
						kind={type}
						bind:value={() => category, (v) => (categoryId = v)}
						error={errors.categoryId}
						errorId="category-error"
						oncreate={() => (categoryOpen = true)}
					/>
				</li>
				{#if data.rules.length && !item.cuotas}
					<li class:bad={errors.recurringId}>
						<OptionPicker
							name="recurringId"
							icon="repeat"
							legend={item.isCredit ? t.fixedIncome : t.fixedOutcome}
							title={item.isCredit ? t.fixedIncome : t.fixedOutcome}
							items={[{ id: '', name: t.none, icon: 'categories', color: null }, ...data.rules]}
							bind:value={recurringId}
							placeholder={t.none}
							error={errors.recurringId}
							errorId="rule-error"
						>
							{#snippet empty()}<p class="hint pad">{t.noOptions}</p>{/snippet}
						</OptionPicker>
					</li>
				{/if}
			{/if}
		</Group>

		{#if data.rememberLabel}
			{#snippet toggle()}<Toggle id="remember" name="remember" bind:checked={remember} />{/snippet}
			<Group>
				<Row title={t.remember(data.rememberLabel)} labelFor="remember" trailing={toggle} />
			</Group>
		{/if}

		{#if formError}<p class="error" role="alert">{formError}</p>{/if}
	</FormShell>

	<div class="actions">
		<Button type="submit" form="import-form" disabled={submitting || !description.trim()}>
			{t.approve}
		</Button>
	</div>
</div>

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
	.review {
		display: flex;
		flex-direction: column;
		gap: var(--space-4);
	}

	.hero {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--space-1);
		text-align: center;
	}

	.hero > :global(.amount) {
		align-self: stretch;
	}

	.original {
		margin: 0;
		max-width: 100%;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		color: var(--text-muted);
		font-size: var(--font-size-sm);
	}

	.review :global(#import-form.submitting > *) {
		opacity: 0.55;
	}

	.field {
		display: flex;
		flex-direction: column;
		gap: var(--space-1);
	}

	.actions :global(.btn) {
		width: 100%;
	}

	.hint {
		margin: 0;
		color: var(--text-muted);
		font-size: var(--font-size-sm);
	}

	.hint.pad {
		padding: var(--space-3) var(--space-4);
	}

	.error.pad {
		padding: 0 var(--space-4) var(--space-3);
	}

	.error {
		color: var(--negative);
		font-size: var(--font-size-sm);
	}
</style>
