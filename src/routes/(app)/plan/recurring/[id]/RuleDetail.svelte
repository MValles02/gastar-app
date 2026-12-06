<script lang="ts">
	import { resolve } from '$app/paths';
	import { autosave } from '#lib/autosave.ts';
	import { DESCRIPTION_MAX_LENGTH } from '#lib/constants.ts';
	import { es } from '#lib/copy/es.ts';
	import { formatMoney, toCurrency } from '#lib/money.ts';
	import { archived, categoriesFor } from '#lib/movement.ts';
	import { withWizard } from '#lib/plan-wizard.ts';
	import { patchShallow } from '#lib/open-shallow.ts';
	import DetailLifecycle from '#lib/components/DetailLifecycle.svelte';
	import Group from '#lib/components/base/Group.svelte';
	import Glyph from '#lib/components/base/Glyph.svelte';
	import Row from '#lib/components/base/Row.svelte';
	import DayOfMonthPicker from '#lib/components/pickers/DayOfMonthPicker.svelte';
	import InlineText from '#lib/components/InlineText.svelte';
	import Amount from '#lib/components/base/Amount.svelte';
	import OptionPicker from '#lib/components/pickers/OptionPicker.svelte';
	import type { PageData } from './$types';

	/**
	 * A recurring rule's detail and edit in one, as a drawer over the screen it was opened from (shallow
	 * route): tapping a row or the amount changes it, and every change saves on its own (`?/update`)
	 * with a Deshacer toast. Desactivar / Activar and Eliminar (with confirm) sit below.
	 */
	let { data }: { data: PageData } = $props();

	// A reload (Activar, Desactivar, Deshacer) brings the stored rule back in; a save sets it at once.
	let r = $derived(data);

	const income = $derived(r.type === 'income');
	const currency = $derived(toCurrency(r.currency));
	const path = $derived(resolve(`plan/recurring/${r.id}`));
	const lifecycle = $derived(es.lifecycle.rule);
	const noun = $derived(income ? lifecycle.noun.income : lifecycle.noun.outcome);

	// What the update action stores, as the strings it takes (the server's `toFormValues`).
	const values = $derived<Record<string, string>>(r.values);

	const accounts = $derived(r.accounts.map((a) => ({ ...a, name: archived(a.name, a.archived) })));
	const categories = $derived(
		categoriesFor(r.categories, r.type, null).map((c) => ({
			...c,
			name: archived(c.name, c.archived)
		}))
	);

	let errors = $state<Record<string, string>>({});

	async function save(key: string, value: string) {
		if (value === values[key]) return null;
		const error = await autosave<{ rule: typeof data }>({
			path: `${path}?/update`,
			fields: { [key]: value },
			previous: { [key]: values[key] },
			apply: (res) => {
				r = { ...res.rule, wizard: data.wizard };
				patchShallow('rule', res.rule);
				errors = {};
			}
		});
		errors[key] = error ?? '';
		return error;
	}
</script>

{#snippet empty()}<p class="hint">{es.plan.recurring.noOptions}</p>{/snippet}

<div class="detail">
	<div class="hero">
		<Glyph category={{ icon: r.category.icon, color: r.category.color }} size="hero" />
		<p class="name">{r.description}</p>
		<div class="amount">
			<InlineText
				label={es.ui.amount}
				inputmode="decimal"
				amount
				value={values.amount}
				onsave={(next) => save('amount', next)}
			>
				{#snippet display()}
					<Amount cents={r.amount} {currency} tone={income ? 'income' : 'expense'} />
				{/snippet}
			</InlineText>
		</div>
		{#if r.previousAmount !== null}
			<p class="note">{es.plan.recurring.previous(formatMoney(r.previousAmount, currency))}</p>
		{/if}
		{#if r.thisMonth}
			<p class="state" data-tone="muted">
				{r.thisMonth.label}
			</p>
		{/if}
	</div>

	<Group>
		<Row title={es.movements.description} glyph={{ icon: 'pencil', tone: 'neutral' }}>
			{#snippet trailing()}
				<InlineText
					label={es.movements.description}
					value={values.description}
					maxlength={DESCRIPTION_MAX_LENGTH}
					required
					onsave={(next) => save('description', next)}
				>
					{#snippet display()}{r.description}{/snippet}
				</InlineText>
			{/snippet}
		</Row>
		<li>
			<OptionPicker
				name="accountId"
				icon="wallet"
				legend={es.ui.account}
				title={es.plan.recurring.pickAccount}
				items={accounts}
				bind:value={() => values.accountId, (v) => void save('accountId', v)}
				placeholder={es.movements.choose}
				error={errors.accountId}
				errorId="account-error"
				{empty}
			/>
		</li>
		<li>
			<OptionPicker
				name="categoryId"
				icon="tag"
				legend={es.ui.category}
				title={es.plan.recurring.pickCategory}
				items={categories}
				bind:value={() => values.categoryId, (v) => void save('categoryId', v)}
				placeholder={es.movements.choose}
				error={errors.categoryId}
				errorId="category-error"
				{empty}
			/>
		</li>
		<li>
			<DayOfMonthPicker
				bind:value={() => values.dayOfMonth, (v) => void save('dayOfMonth', v)}
				error={errors.dayOfMonth}
			/>
		</li>
		{#if r.endsMonthLabel}
			<Row
				readonly
				title={es.plan.recurring.lastInstallment}
				glyph={{ icon: 'clock', tone: 'neutral' }}
			>
				{#snippet trailing()}{r.endsMonthLabel}{/snippet}
			</Row>
		{/if}
	</Group>

	<DetailLifecycle
		{path}
		sheet="rule"
		archiveIcon="pause"
		unarchiveIcon="play"
		can={{ canArchive: !r.archived, canUnarchive: r.archived, canDelete: true }}
		messages={{
			archive: lifecycle.archive,
			archiveTitle: lifecycle.archiveTitle(noun),
			archiveBody: lifecycle.archiveBody,
			unarchive: lifecycle.unarchive,
			deleteTitle: lifecycle.deleteTitle(noun),
			deleteBody: lifecycle.deleteBody
		}}
		actions={{
			archive: `${path}?/archive`,
			unarchive: `${path}?/archive`,
			delete: withWizard(`${path}?/delete`, data.wizard)
		}}
		note={r.cannotRegister}
	/>
</div>

<style>
	.detail {
		display: flex;
		flex-direction: column;
		gap: var(--space-5);
	}

	.hero {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--space-2);
		text-align: center;
	}

	.name,
	.note {
		margin: 0;
		color: var(--text-muted);
	}

	.note {
		font-size: var(--font-size-sm);
	}

	.amount {
		max-width: 100%;
		font-family: var(--font-display);
		font-size: var(--font-size-hero);
		font-weight: 500;
		font-variant-numeric: tabular-nums;
	}

	.state {
		margin: 0;
		color: var(--tone);
		font-size: var(--font-size-sm);
		font-weight: 500;
	}

	.hint {
		padding: var(--space-4);
		color: var(--text-muted);
	}
</style>
