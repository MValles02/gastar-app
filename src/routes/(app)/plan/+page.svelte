<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { afterNavigate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Amount from '#lib/components/base/Amount.svelte';
	import Button from '#lib/components/base/Button.svelte';
	import EmptyState from '#lib/components/base/EmptyState.svelte';
	import Group from '#lib/components/base/Group.svelte';
	import Header from '#lib/components/base/Header.svelte';
	import SectionLabel from '#lib/components/base/SectionLabel.svelte';
	import Status from '#lib/components/base/Status.svelte';
	import Tile from '#lib/components/base/Tile.svelte';
	import ConfirmDialog from '#lib/components/ConfirmDialog.svelte';
	import { es } from '#lib/copy/es.ts';
	import { hydrated } from '#lib/hydrated.svelte.ts';
	import { stripFlags } from '#lib/nav-stack.svelte.ts';
	import { limitFlag } from '#lib/toast-flags.ts';
	import { openShallow } from '#lib/open-shallow.ts';
	import { PLAN_CURRENCY, PLAN_TONE } from '#lib/plan.ts';
	import LimitList from './LimitList.svelte';
	import RecurringRow from './RecurringRow.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	// Without JavaScript there is no toast: the server-rendered status stands in until hydration.
	const mounted = hydrated();
	// An alert's `?limit=<categoryId>` opens that limit's drawer over the plan, then drops the flag
	// (before the push: stripping replaces the entry's state).
	async function openLimit(id: string) {
		await stripFlags(['limit']);
		await openShallow(null, resolve(`plan/limits/${id}`), 'limit');
	}

	afterNavigate(({ shallow, type }) => {
		if (shallow && type === 'goto') return;
		if (data.planSaved) {
			toast.success(es.plan.saved);
			void stripFlags();
		}
		const limit = limitFlag(page.url.searchParams);
		if (limit) void openLimit(limit);
	});
</script>

<svelte:head>
	<title>{es.ui.docTitle(es.plan.title)}</title>
</svelte:head>

<Header variant="tab" title={es.plan.title} />

<div class="page">
	{#if !mounted.current && data.planSaved}<p role="status">{es.plan.saved}</p>{/if}

	{#if !data.hasAccount}
		<EmptyState icon="accounts" text={es.plan.noAccounts}>
			{#snippet action()}
				<Button
					href={resolve('accounts/new')}
					onclick={(e) => openShallow(e, resolve('accounts/new'), 'newAccount')}
				>
					{es.plan.createAccount}
				</Button>
			{/snippet}
		</EmptyState>
	{:else}
		{#if data.plan.summary}
			{@const s = data.plan.summary}
			<section class="hero" aria-labelledby="summary-heading">
				<SectionLabel as="h2" id="summary-heading" text={es.plan.available}>
					{#snippet aside()}
						{#if data.plan.statusLabel}
							<Status tone={PLAN_TONE[s.status]} label={data.plan.statusLabel} />
						{/if}
					{/snippet}
				</SectionLabel>
				<Amount size="hero" as="p" cents={s.available} currency={PLAN_CURRENCY} tone="neutral" />
			</section>

			<div class="figures">
				<Tile eyebrow={es.plan.income}>
					<Amount size="tile" as="p" cents={s.income} currency={PLAN_CURRENCY} tone="income" />
				</Tile>
				<Tile eyebrow={es.plan.pendingBills}>
					<Amount
						size="tile"
						as="p"
						cents={-s.pendingBills}
						currency={PLAN_CURRENCY}
						tone="expense"
					/>
				</Tile>
				<Tile
					eyebrow={es.plan.savings.title}
					ariaLabel={es.plan.savings.title}
					href={resolve('plan/savings')}
					onclick={(e) => openShallow(e, resolve('plan/savings'), 'savings')}
					indicator="arrow"
				>
					<Amount size="tile" as="p" cents={s.savings} currency={PLAN_CURRENCY} />
				</Tile>
				<Tile eyebrow={es.plan.spent}>
					<Amount size="tile" as="p" cents={-s.spent} currency={PLAN_CURRENCY} tone="expense" />
				</Tile>
				<div class="wide">
					<Tile eyebrow={es.plan.dollar}>
						{#if data.plan.rate === null}
							<p class="note">{es.plan.recurring.noRate}</p>
						{:else}
							<Amount size="tile" as="p" cents={data.plan.rate} currency={PLAN_CURRENCY} />
						{/if}
					</Tile>
				</div>
			</div>
			{#if data.plan.missingRate}
				<p role="note" class="note">{es.plan.missingRate}</p>
			{/if}

			<section aria-labelledby="limits-heading">
				<SectionLabel
					id="limits-heading"
					text={es.plan.limits.title}
					action={{
						href: resolve('plan/limits/new'),
						label: es.plan.limits.new,
						onclick: (e) => openShallow(e, resolve('plan/limits/new'), 'newLimit')
					}}
				/>
				<LimitList limits={s.limits} />
			</section>
		{:else}
			<div class="no-plan">
				{#if data.plan.endedMonthName}
					<p class="note">{es.plan.noPlan.ended(data.plan.endedMonthName)}</p>
				{/if}
				<EmptyState icon="plan" text={es.plan.noPlan.title}>
					{#snippet action()}
						<Button href={resolve('plan/setup')}>{es.plan.noPlan.create}</Button>
					{/snippet}
				</EmptyState>
			</div>
		{/if}

		{#if data.plan.summary || data.incomes.length || data.outcomes.length || data.inactive.length}
			<section aria-labelledby="income-heading">
				<SectionLabel
					id="income-heading"
					text={es.plan.recurring.incomeTitle}
					action={{
						href: resolve('plan/recurring/new?type=income'),
						label: es.plan.recurring.newIncome,
						onclick: (e) => openShallow(e, resolve('plan/recurring/new?type=income'), 'newRule')
					}}
				/>
				{#if data.incomes.length}
					<Group>
						{#each data.incomes as r (r.id)}<RecurringRow row={r} />{/each}
					</Group>
				{:else}
					<EmptyState icon="plan" text={es.plan.recurring.noIncomes} />
				{/if}
			</section>

			<section aria-labelledby="outcome-heading">
				<SectionLabel
					id="outcome-heading"
					text={es.plan.recurring.outcomeTitle}
					action={{
						href: resolve('plan/recurring/new?type=outcome'),
						label: es.plan.recurring.newOutcome,
						onclick: (e) => openShallow(e, resolve('plan/recurring/new?type=outcome'), 'newRule')
					}}
				/>
				{#if data.outcomes.length}
					<Group>
						{#each data.outcomes as r (r.id)}<RecurringRow row={r} />{/each}
					</Group>
				{:else}
					<EmptyState icon="plan" text={es.plan.recurring.noOutcomes} />
				{/if}
			</section>

			{#if data.inactive.length}
				<section aria-labelledby="inactive-heading">
					<SectionLabel id="inactive-heading" text={es.plan.recurring.inactiveTitle} />
					<Group>
						{#each data.inactive as r (r.id)}<RecurringRow row={r} />{/each}
					</Group>
				</section>
			{/if}
		{/if}

		{#if data.plan.summary}
			<ConfirmDialog
				triggerLabel={es.plan.delete.action}
				triggerVariant="destructive"
				title={es.plan.delete.title}
				confirmLabel={es.plan.delete.confirm}
				action="?/delete"
			>
				{es.plan.delete.body}
			</ConfirmDialog>
		{/if}
	{/if}
</div>

<style>
	.page {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: var(--space-5);
	}

	.note {
		color: var(--text-muted);
	}

	.hero {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
	}

	.figures {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: var(--space-3);
	}

	.wide {
		grid-column: 1 / -1;
		display: grid;
	}

	.no-plan {
		display: flex;
		flex-direction: column;
		align-items: center;
	}
</style>
