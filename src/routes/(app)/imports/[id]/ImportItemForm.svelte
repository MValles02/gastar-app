<script lang="ts">
	import { untrack } from 'svelte';
	import { resolve } from '$app/paths';
	import Group from '#lib/components/base/Group.svelte';
	import CreateInPlace from '#lib/components/forms/CreateInPlace.svelte';
	import FormShell from '#lib/components/forms/FormShell.svelte';
	import Amount from '#lib/components/base/Amount.svelte';
	import Button from '#lib/components/base/Button.svelte';
	import OptionPicker from '#lib/components/pickers/OptionPicker.svelte';
	import FieldError from '#lib/components/base/FieldError.svelte';
	import Row from '#lib/components/base/Row.svelte';
	import Segmented from '#lib/components/base/Segmented.svelte';
	import TextField from '#lib/components/base/Field.svelte';
	import Toggle from '#lib/components/base/Toggle.svelte';
	import { DESCRIPTION_MAX_LENGTH } from '#lib/constants.ts';
	import { es } from '#lib/copy/es.ts';
	import { formatMoney } from '#lib/money.ts';
	import { categoryOptions } from '#lib/movement.ts';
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
	let create: CreateInPlace;
	const newCategory = {
		label: es.categories.new,
		onclick: () =>
			create.category((c) => {
				createdCategories.push(c);
				categoryId = c.id;
			})
	};
	const newAccount = {
		label: es.accounts.new,
		onclick: () =>
			create.account((a) => {
				// Only an account in the item's currency is a valid counter account.
				if (a.currency !== item.currency) return;
				createdAccounts.push({ ...a, meta: a.currency });
				counterId = a.id;
			})
	};

	// An import item has no saved category to keep pickable.
	const allCategories = $derived([...data.categories, ...createdCategories]);
	const pickableCategories = $derived(
		isTransfer ? allCategories : categoryOptions(allCategories, type, null)
	);
	// A category the type rules out is not posted (picking the type back brings it back).
	const category = $derived(pickableCategories.some((c) => c.id === categoryId) ? categoryId : '');

	const ORIGINAL = 'max-w-full truncate font-size-sm text-muted-foreground';
</script>

<div class="flex flex-col gap-4">
	<div
		class="flex flex-col items-center gap-1 text-center"
		role="region"
		aria-label={t.regionLabel}
	>
		<Amount
			as="p"
			size="hero"
			cents={item.amount}
			currency={item.currency}
			tone={item.isCredit ? 'income' : 'expense'}
		/>
		<p class={ORIGINAL}>{t.original(item.dateLabel, item.rawDescription)}</p>
		{#if item.cuotas}
			<p class={ORIGINAL}>
				{es.imports.inbox.cuotas(item.cuotas.n, formatMoney(item.cuotas.amount, item.currency))}
			</p>
		{/if}
	</div>

	<FormShell
		id="import-form"
		class={submitting ? '*:opacity-55' : undefined}
		action="{path}?/approve"
		bar={false}
		onfailure={(d: { errors?: Record<string, string | undefined> }) => (errors = d.errors ?? {})}
		onsaved={(location: string) => ondone(importDoneOf(location))}
		errorToast={t.approveFailed}
		bind:submitting
	>
		{#if item.cuotas}
			<input type="hidden" name="type" value="outcome" />
		{:else}
			<div class="flex flex-col gap-1">
				<span id="type-label" class="sr-only">{t.type}</span>
				<Segmented name="type" options={typeOptions} bind:value={type} labelledby="type-label" />
				<FieldError message={errors.type} />
			</div>
		{/if}

		<Group>
			<li data-invalid={!!errors.description || undefined}>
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
				<li data-invalid={!!errors.counterAccountId || undefined}>
					<OptionPicker
						name="counterAccountId"
						icon="wallet"
						legend={item.isCredit ? t.origin : t.destination}
						title={item.isCredit ? t.pickOrigin : t.pickDestination}
						items={[...data.accounts, ...createdAccounts]}
						bind:value={counterId}
						placeholder={t.pick}
						empty={t.needAccount}
						create={newAccount}
						error={errors.counterAccountId}
						errorId="counter-error"
					/>
				</li>
			{:else}
				<li data-invalid={!!errors.categoryId || undefined}>
					<OptionPicker
						name="categoryId"
						icon="tag"
						legend={es.ui.category}
						title={es.ui.pickCategory}
						items={pickableCategories}
						bind:value={() => category, (v) => (categoryId = v)}
						placeholder={t.pick}
						empty={es.ui.noCategories}
						search
						create={newCategory}
						error={errors.categoryId}
						errorId="category-error"
					/>
				</li>
				{#if data.rules.length && !item.cuotas}
					<li data-invalid={!!errors.recurringId || undefined}>
						<OptionPicker
							name="recurringId"
							icon="repeat"
							legend={es.ui.fixed[item.isCredit ? 'income' : 'outcome']}
							items={[{ id: '', name: t.none, icon: 'categories', color: null }, ...data.rules]}
							bind:value={recurringId}
							placeholder={t.none}
							empty={es.ui.noOptions}
							error={errors.recurringId}
							errorId="rule-error"
						/>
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

		<FieldError message={formError} />
	</FormShell>

	<div>
		<Button
			type="submit"
			form="import-form"
			class="w-full"
			disabled={submitting || !description.trim()}
		>
			{t.approve}
		</Button>
	</div>
</div>

<CreateInPlace kind={type} bind:this={create} />
