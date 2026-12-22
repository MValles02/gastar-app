<script lang="ts">
	import { toast } from 'svelte-sonner';
	import AmountInput from '#lib/components/AmountInput.svelte';
	import FieldError from '#lib/components/base/FieldError.svelte';
	import Group from '#lib/components/base/Group.svelte';
	import CreateInPlace, { Created } from '#lib/components/forms/CreateInPlace.svelte';
	import FormShell from '#lib/components/forms/FormShell.svelte';
	import OptionPicker, { type PickerItem } from '#lib/components/pickers/OptionPicker.svelte';
	import { es } from '#lib/copy/es.ts';
	import { balanceGap, formatMoney, isWholeFor, parseAmount, type Currency } from '#lib/money.ts';
	import { categoryOptions } from '#lib/movement.ts';

	/**
	 * The account's "Ajustar saldo" form: the balance there really is, the movement that makes up the
	 * difference and its category. The server works the difference out again on save; when it refuses, the
	 * balance here may be an old one, so the screen reloads and shows the current difference.
	 */
	let {
		action,
		balance,
		currency,
		categories,
		cardImports,
		cardPending,
		reload,
		onclose
	}: {
		action: string;
		balance: number;
		currency: Currency;
		categories: (PickerItem & { kind: string | null })[];
		/** The account has credit card purchases the bank may not have debited yet. */
		cardImports: boolean;
		/** What the bank has not debited yet, when it is known; else 0. */
		cardPending: number;
		/** Loads the account again, balance included. */
		reload: () => Promise<void>;
		onclose: () => void;
	} = $props();

	type Errors = Partial<Record<'form' | 'amount' | 'categoryId', string>>;

	let amount = $state('');
	let categoryId = $state('');
	let errors = $state<Errors>({});

	const actual = $derived(parseAmount(amount));
	const valid = $derived(actual !== null && isWholeFor(actual, currency));
	/** Null until a valid balance is typed. */
	const gap = $derived(actual !== null && valid ? balanceGap(balance, actual, currency) : null);
	const type = $derived(gap !== null && gap > 0 ? 'income' : 'outcome');

	const created = new Created();
	const options = $derived(categoryOptions([...categories, ...created.categories], type, null));
	// A category the difference's sign rules out is not posted (typing it back brings it back).
	const category = $derived(options.some((c) => c.id === categoryId) ? categoryId : '');

	function pickCategory(id: string) {
		categoryId = id;
		errors.categoryId = undefined;
	}

	/** The server's checks and messages, before posting. */
	function validate() {
		errors = {
			amount:
				actual === null
					? es.accounts.errors.initialBalance
					: valid
						? undefined
						: es.common.amount.arsWhole,
			categoryId: category ? undefined : es.movements.errors.category
		};
		return !errors.amount && !errors.categoryId;
	}

	async function refused(data: { errors?: Errors }) {
		errors = data.errors ?? {};
		await reload();
	}

	async function saved() {
		await reload();
		onclose();
		toast.success(es.ui.saved);
	}
</script>

<FormShell {action} {validate} onfailure={refused} onsaved={saved} canSave={gap !== 0}>
	<div class="flex flex-col gap-2">
		<p class="text-center text-muted-foreground">{es.accounts.adjust.amount}</p>
		<AmountInput
			bind:value={() => amount, (v) => ((amount = v), (errors.amount = undefined))}
			{currency}
			error={errors.amount}
		/>
		<!-- Always there, so the rows below do not move while typing. -->
		<p class="min-h-lh text-center text-muted-foreground" aria-live="polite">
			{#if gap === 0}
				{#if !errors.amount}{es.accounts.adjust.same}{/if}
			{:else if gap !== null}
				{es.accounts.adjust[type](formatMoney(gap, currency))}
			{/if}
		</p>
	</div>

	<Group outlineErrors>
		<li data-invalid={!!errors.categoryId || undefined}>
			<OptionPicker
				name="categoryId"
				icon="tag"
				legend={es.ui.category}
				title={es.ui.pickCategory}
				items={options}
				bind:value={() => category, pickCategory}
				placeholder={es.movements.choose}
				empty={es.ui.noCategories}
				search
				create={created.category((c) => pickCategory(c.id))}
				error={errors.categoryId}
				errorId="adjust-category-error"
			/>
		</li>
	</Group>

	<FieldError message={errors.form} />
	{#if cardPending > 0}
		<p class="text-center font-size-sm text-muted-foreground">
			{es.accounts.adjust.cardPendingNote(formatMoney(cardPending, currency))}
		</p>
	{:else if cardImports}
		<p class="text-center font-size-sm text-muted-foreground">{es.accounts.adjust.cardNote}</p>
	{/if}
</FormShell>

<CreateInPlace kind={type} {created} />
