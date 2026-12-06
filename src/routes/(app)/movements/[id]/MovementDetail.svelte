<script lang="ts">
	import { type ComponentProps, untrack } from 'svelte';
	import { appear } from '#lib/motion.ts';
	import { toast } from 'svelte-sonner';
	import { resolve } from '$app/paths';
	import { autosave } from '#lib/autosave.ts';
	import { MIN_DAY } from '#lib/dates.ts';
	import { CURRENCY_SYMBOL } from '#lib/money.ts';
	import { DESCRIPTION_MAX_LENGTH } from '#lib/constants.ts';
	import { es } from '#lib/copy/es.ts';
	import { archived, categoriesFor, movementNeeds } from '#lib/movement.ts';
	import ConfirmDialog from '#lib/components/ConfirmDialog.svelte';
	import { closeAfterDelete, formScreen } from '#lib/components/forms/form-enhance.ts';
	import InlineText from '#lib/components/InlineText.svelte';
	import Amount from '#lib/components/base/Amount.svelte';
	import Glyph from '#lib/components/base/Glyph.svelte';
	import Group from '#lib/components/base/Group.svelte';
	import Row from '#lib/components/base/Row.svelte';
	import CategoryPicker from '#lib/components/categories/CategoryPicker.svelte';
	import CrossCurrencyRows from '#lib/components/movements/CrossCurrencyRows.svelte';
	import DatePicker from '#lib/components/pickers/DatePicker.svelte';
	import OptionPicker from '#lib/components/pickers/OptionPicker.svelte';
	import type { PageData } from './$types';

	/**
	 * A movement's detail and edit in one: tapping a field changes it, and every change saves on its own
	 * (`?/update`) with a Deshacer toast. Lives over the list as a drawer (shallow route) or as the
	 * full /movements/<id> page (the enclosing FormScreen). An account change that needs a Cotización the
	 * movement lacks stays staged until the rate is entered, then everything saves in one post.
	 */
	let {
		data,
		onsaved
	}: {
		data: PageData;
		/** After every save, with the stored movement (the drawer's title is its description). */
		onsaved?: (movement: PageData['movement']) => void;
	} = $props();

	type Movement = PageData['movement'];
	const screen = formScreen();
	const drawer = screen.variant === 'drawer';
	const onclose = () => screen.onclose?.();

	let m = $state<Movement>(untrack(() => data.movement));
	// Fixed payments the movement can link to; they depend on its type and account currency, so every save refreshes them.
	let rules = $state(untrack(() => data.rules));
	// What the update action stores, as the strings it takes (the server's `toFormValues`).
	let values = $state<Record<string, string>>(untrack(() => data.values));
	type Saved = { movement: Movement; rules: typeof data.rules; values: typeof data.values };
	function applySaved(r: Saved) {
		m = r.movement;
		rules = r.rules;
		values = r.values;
		onsaved?.(r.movement);
	}

	// Account changes that wait for a Cotización: they are saved together, in one post, once it is entered.
	let pending = $state<Record<string, string>>({});
	const isTransfer = $derived(m.type === 'transfer');

	const accounts = $derived(
		data.accounts.map((a) => ({ ...a, name: archived(a.name, a.archived), archived: false }))
	);
	const categories = $derived(
		categoriesFor(data.categories, m.type, m.categoryId).map((c) => ({
			...c,
			name: archived(c.name, c.archived),
			archived: false
		}))
	);
	const glyph = $derived(
		isTransfer
			? ({ icon: 'transfer', tone: 'transfer' } as const)
			: { category: { icon: m.categoryIcon, color: m.categoryColor } }
	);

	let errors = $state<Record<string, string>>({});
	const originId = $derived(pending.accountId ?? m.accountId);
	const destinationId = $derived(pending.destinationAccountId ?? m.destinationAccountId ?? '');
	const currencyOf = (id: string) => data.accounts.find((a) => a.id === id)?.currency;
	const crossCurrency = $derived(
		movementNeeds(m.type, { origin: currencyOf(originId), destination: currencyOf(destinationId) })
			.rate
	);

	const path = $derived(resolve(`movements/${m.id}`));

	const ruleItems = $derived([
		{ id: '', name: es.movements.none, icon: 'categories', color: null },
		...rules
	] as ComponentProps<typeof OptionPicker>['items']);
	async function linkRule(v: string) {
		if (v === (m.recurringId ?? '')) return;
		errors.recurringId =
			(await autosave<Saved>({
				path: `${path}?/link`,
				fields: { recurringId: v },
				previous: { recurringId: m.recurringId ?? '' },
				apply: (r) => {
					applySaved(r);
					errors = {};
				}
			})) ?? '';
	}

	function save(fields: Record<string, string>) {
		// A transfer account change can drop or add fields: undo restores the whole prior state.
		const touchesAccount = 'accountId' in fields || 'destinationAccountId' in fields;
		const keys = [
			...Object.keys(fields),
			...(isTransfer && touchesAccount
				? ['accountId', 'destinationAccountId', 'exchangeRate', 'amount']
				: [])
		];
		const previous = Object.fromEntries(keys.map((k) => [k, values[k]]));
		return autosave<Saved>({
			path: `${path}?/update`,
			fields,
			previous,
			apply: (r) => {
				applySaved(r);
				pending = {};
				errors = {};
			}
		});
	}

	// Whether the staged fields still lack the Cotización the server needs (same rules as resolveMovement).
	function missingRate(f: Record<string, string>) {
		if (!isTransfer) return false;
		const needs = movementNeeds(m.type, {
			origin: currencyOf(f.accountId ?? m.accountId),
			destination: currencyOf(f.destinationAccountId ?? m.destinationAccountId ?? '')
		});
		return needs.rate && !f.exchangeRate && !m.exchangeRate;
	}

	// The picker returns focus to its row as it closes: take it back (or focus the rate that is needed).
	// Kept on purpose: the picker drawer (vaul-svelte over bits-ui) hands focus back to its trigger as its
	// close animation ends, which would take focus from anything focused sooner. So the wanted rate
	// waits in `wantsRate` until a picker reports it has finished closing (`runPrompt`).
	let wantsRate = false;
	let rateRows: CrossCurrencyRows | undefined = $state();
	function runPrompt() {
		if (!wantsRate) return;
		wantsRate = false;
		rateRows?.focus();
	}
	/** Edits that do not go through a picker have no drawer to wait for. */
	const commitThenPrompt = async (extra: Record<string, string>) => {
		const r = await commit(extra);
		runPrompt();
		return r;
	};

	/** Saves the staged fields plus `extra` in one post, or keeps them staged while the rate is missing. */
	async function commit(extra: Record<string, string>) {
		const fields = { ...pending, ...extra };
		if (!missingRate(fields)) return save(fields);
		Object.assign(pending, extra);
		wantsRate = true;
		return null;
	}

	async function saveField(key: string, value: string) {
		if (value === (pending[key] ?? values[key])) return;
		errors[key] = (await commit({ [key]: value })) ?? '';
	}

	async function saveAccount(key: 'accountId' | 'destinationAccountId', id: string) {
		if (id === (pending[key] ?? values[key])) return;
		if (id === values[key]) {
			delete pending[key];
			return;
		}
		errors[key] = (await commit({ [key]: id })) ?? '';
	}

	const needsRate = $derived(crossCurrency && !m.exchangeRate && !pending.exchangeRate);
	// Closing with a change still waiting for the rate drops it: say so.
	$effect(() => () => {
		if (Object.keys(untrack(() => pending)).length) toast.error(es.movements.toasts.accountFailed);
	});

	const saveRate = (next: string) => commitThenPrompt({ exchangeRate: next });

	let deleteOpen = $state(false);
	/** Drawer: the delete's answer (the page follows its redirect to the list). */
	const deleted = closeAfterDelete(onclose, () => (errors.delete = es.movements.delete.failed));
</script>

{#snippet empty()}<p class="hint">{es.movements.noOptions}</p>{/snippet}

<div class="detail" class:drawer>
	<div class="top">
		<Glyph size="hero" {...glyph} />
		<div class="amount">
			<InlineText
				label={es.ui.amount}
				inputmode="decimal"
				amount
				prefix={CURRENCY_SYMBOL[m.accountCurrency]}
				value={values.amount}
				onsave={(next) => commitThenPrompt({ amount: next })}
			>
				{#snippet display()}
					<Amount
						cents={m.amount}
						currency={m.accountCurrency}
						tone={m.type === 'income' ? 'income' : m.type === 'outcome' ? 'expense' : 'transfer'}
					/>
				{/snippet}
			</InlineText>
		</div>
	</div>

	<Group>
		<Row title={es.movements.description} glyph={{ icon: 'pencil', tone: 'neutral' }}>
			{#snippet trailing()}
				<InlineText
					label={es.movements.description}
					value={values.description}
					maxlength={DESCRIPTION_MAX_LENGTH}
					onsave={(next) => commitThenPrompt({ description: next })}
				>
					{#snippet display()}{m.description}{/snippet}
				</InlineText>
			{/snippet}
		</Row>
		{#if !isTransfer}
			<li>
				<CategoryPicker
					items={categories}
					kind={m.type}
					bind:value={() => m.categoryId ?? '', (v) => void saveField('categoryId', v)}
					error={errors.categoryId}
					errorId="category-error"
				/>
			</li>
		{/if}
		<li>
			<OptionPicker
				name="accountId"
				icon="wallet"
				legend={isTransfer ? es.movements.from : es.ui.account}
				title={isTransfer ? es.movements.from : es.ui.account}
				items={accounts}
				bind:value={() => originId, (v) => void saveAccount('accountId', v)}
				onclosed={runPrompt}
				placeholder={es.movements.choose}
				error={errors.accountId}
				errorId="account-error"
				{empty}
			/>
		</li>
		{#if isTransfer}
			<li>
				<OptionPicker
					name="destinationAccountId"
					icon="wallet"
					legend={es.movements.to}
					title={es.movements.to}
					items={accounts}
					bind:value={() => destinationId, (v) => void saveAccount('destinationAccountId', v)}
					excludeId={originId}
					onclosed={runPrompt}
					placeholder={es.movements.choose}
					error={errors.destinationAccountId}
					errorId="destination-error"
					{empty}
				/>
			</li>
			{#if crossCurrency}
				<CrossCurrencyRows
					bind:this={rateRows}
					rate={values.exchangeRate}
					rateCents={m.exchangeRate}
					open={needsRate}
					required={needsRate}
					onsave={saveRate}
					error={needsRate ? es.movements.errors.rate : undefined}
					converted={m.destinationAmount !== null &&
					m.destinationCurrency &&
					!pending.accountId &&
					!pending.destinationAccountId
						? { cents: m.destinationAmount, currency: m.destinationCurrency }
						: null}
					destinationFirst
				/>
			{/if}
		{/if}
		<li>
			<DatePicker
				presets
				name="occurredAt"
				label={es.movements.date}
				min={MIN_DAY}
				bind:value={() => values.occurredAt, (v) => void saveField('occurredAt', v)}
				plain
				onclosed={runPrompt}
				error={errors.occurredAt}
				errorId="date-error"
			/>
		</li>
		{#if !isTransfer && (rules.length || m.recurringId)}
			<li>
				<OptionPicker
					name="recurringId"
					icon="repeat"
					legend={es.movements.pagoFijo[m.type === 'income' ? 'income' : 'outcome']}
					title={es.movements.pagoFijo[m.type === 'income' ? 'income' : 'outcome']}
					items={ruleItems}
					bind:value={() => m.recurringId ?? '', (v) => void linkRule(v)}
					placeholder={es.movements.none}
					error={errors.recurringId}
					errorId="rule-error"
					{empty}
				/>
			</li>
		{/if}
	</Group>

	{#if errors.delete}<p class="error" role="alert" in:appear>{errors.delete}</p>{/if}
	<Group>
		<Row
			danger
			glyph={{ icon: 'trash' }}
			title={es.movements.delete.action}
			onclick={() => (deleteOpen = true)}
		/>
	</Group>
	<ConfirmDialog
		bind:open={deleteOpen}
		title={es.movements.delete.title}
		confirmLabel={es.movements.delete.action}
		action="{path}?/delete"
		closeOnFailure={drawer}
		ondone={drawer ? deleted : undefined}
	>
		{es.movements.delete.body}
	</ConfirmDialog>
</div>

<style>
	.detail {
		display: flex;
		flex-direction: column;
		gap: var(--space-5);
	}

	.detail.drawer {
		min-height: 0;
		overflow-y: auto;
		padding: var(--space-1) var(--space-4) calc(var(--space-4) + env(safe-area-inset-bottom));
	}

	.top {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--space-1);
		text-align: center;
	}

	.amount {
		max-width: 100%;
		font-family: var(--font-display);
		font-size: var(--font-size-hero);
		font-weight: 500;
		font-variant-numeric: tabular-nums;
	}

	/* The currency symbol stays while the amount is edited, smaller and muted like the read state. */
	.amount :global(.prefix) {
		font-size: 0.55em;
		font-weight: 500;
	}

	.hint {
		padding: var(--space-4);
		color: var(--text-muted);
	}

	.error {
		color: var(--negative);
		font-size: var(--font-size-sm);
	}
</style>
