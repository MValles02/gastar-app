<script module lang="ts">
	import type { CreatedAccount } from '#lib/components/accounts/AccountForm.svelte';
	import type { CreatedCategory } from '#lib/components/categories/CategoryForm.svelte';
	import { es } from '#lib/copy/es.ts';
	import type { Currency } from '#lib/money.ts';

	type New<T> = T & { archived: false };

	/**
	 * The categories and accounts a form's pickers created in place, for the form to list after the
	 * server's ones (nothing is refreshed while it is open, so everything typed there stays).
	 * `category(select)` / `account(select)` are an OptionPicker's `create`: "Nueva categoría" /
	 * "Nueva cuenta" open the drawer, and the saved item is listed and handed to `select`. With
	 * `currency`, an account saved in another currency is neither listed nor selected.
	 */
	export class Created {
		categories = $state<New<CreatedCategory>[]>([]);
		accounts = $state<New<CreatedAccount>[]>([]);
		open = $state<'category' | 'account' | null>(null);
		#onCategory: (c: New<CreatedCategory>) => void = () => {};
		#onAccount: (a: New<CreatedAccount>) => void = () => {};
		#currency?: () => Currency;

		constructor(currency?: () => Currency) {
			this.#currency = currency;
		}

		category(select: (c: New<CreatedCategory>) => void) {
			const onclick = () => {
				this.#onCategory = select;
				this.open = 'category';
			};
			return { label: es.categories.new, onclick };
		}

		account(select: (a: New<CreatedAccount>) => void) {
			const onclick = () => {
				this.#onAccount = select;
				this.open = 'account';
			};
			return { label: es.accounts.new, onclick };
		}

		savedCategory(c: CreatedCategory) {
			this.open = null;
			const item = { ...c, archived: false as const };
			this.categories.push(item);
			this.#onCategory(item);
		}

		savedAccount(a: CreatedAccount) {
			this.open = null;
			if (this.#currency && a.currency !== this.#currency()) return;
			const item = { ...a, archived: false as const };
			this.accounts.push(item);
			this.#onAccount(item);
		}
	}
</script>

<script lang="ts">
	import AccountForm from '#lib/components/accounts/AccountForm.svelte';
	import CategoryForm from '#lib/components/categories/CategoryForm.svelte';
	import FormScreen from './FormScreen.svelte';

	/** The "Nueva categoría" and "Nueva cuenta" drawers of `created`, stacked over its form. */
	let {
		created,
		kind = 'outcome'
	}: {
		created: Created;
		/** The movement's type: the new category's preselected "Se usa para". */
		kind?: string;
	} = $props();

	const close = () => (created.open = null);
</script>

<FormScreen
	title={es.categories.new}
	bind:open={() => created.open === 'category', (v) => !v && close()}
	onclose={close}
>
	{#if created.open === 'category'}
		<CategoryForm
			initial={{ kind: kind === 'income' ? 'income' : 'outcome' }}
			oncreated={(c) => created.savedCategory(c)}
		/>
	{/if}
</FormScreen>

<FormScreen
	title={es.accounts.new}
	bind:open={() => created.open === 'account', (v) => !v && close()}
	onclose={close}
>
	{#if created.open === 'account'}
		<AccountForm initial={{}} onsaved={(_, a) => created.savedAccount(a)} />
	{/if}
</FormScreen>
