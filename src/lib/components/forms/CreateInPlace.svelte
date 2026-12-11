<script lang="ts">
	import AccountForm, { type CreatedAccount } from '#lib/components/accounts/AccountForm.svelte';
	import CategoryForm, {
		type CreatedCategory
	} from '#lib/components/categories/CategoryForm.svelte';
	import { es } from '#lib/copy/es.ts';
	import FormScreen from './FormScreen.svelte';

	/**
	 * Create in place: the "Nueva categoría" and "Nueva cuenta" drawers stacked over the form whose
	 * picker offered them (OptionPicker's `create`). `category(then)` / `account(then)` open one and
	 * hand the saved item to `then`, ready to list and select. Each opening starts blank.
	 */
	let {
		kind = 'outcome'
	}: {
		/** The movement's type: the new category's preselected "Se usa para". */
		kind?: string;
	} = $props();

	type New<T> = T & { archived: false };
	let open = $state<'category' | 'account' | null>(null);
	let onCategory: (c: New<CreatedCategory>) => void = () => {};
	let onAccount: (a: New<CreatedAccount>) => void = () => {};

	export function category(then: typeof onCategory) {
		onCategory = then;
		open = 'category';
	}

	export function account(then: typeof onAccount) {
		onAccount = then;
		open = 'account';
	}

	const close = () => (open = null);
</script>

<FormScreen
	title={es.categories.new}
	bind:open={() => open === 'category', (v) => !v && close()}
	onclose={close}
>
	{#if open === 'category'}
		<CategoryForm
			initial={{ kind: kind === 'income' ? 'income' : 'outcome' }}
			oncreated={(c) => {
				close();
				onCategory({ ...c, archived: false });
			}}
		/>
	{/if}
</FormScreen>

<FormScreen
	title={es.accounts.new}
	bind:open={() => open === 'account', (v) => !v && close()}
	onclose={close}
>
	{#if open === 'account'}
		<AccountForm
			initial={{}}
			onsaved={(_, a) => {
				close();
				onAccount({ ...a, archived: false });
			}}
		/>
	{/if}
</FormScreen>
