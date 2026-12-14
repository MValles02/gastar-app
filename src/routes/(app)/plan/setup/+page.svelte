<script lang="ts">
	import Group from '#lib/components/base/Group.svelte';
	import Row from '#lib/components/base/Row.svelte';
	import SectionLabel from '#lib/components/base/SectionLabel.svelte';
	import { untrack } from 'svelte';
	import { enhance } from '$app/forms';
	import { followRedirect, markReplace, upOnClick } from '#lib/nav-stack.svelte.ts';
	import { resolve } from '$app/paths';
	import Button from '#lib/components/base/Button.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { es } from '#lib/copy/es.ts';
	import Amount from '#lib/components/base/Amount.svelte';
	import Toggle from '#lib/components/base/Toggle.svelte';
	import { PLAN_CURRENCY } from '#lib/plan.ts';
	import { setupStepHref, WIZARD_STEPS, wizardStep } from '#lib/plan-wizard.ts';
	import LimitList from '../LimitList.svelte';
	import RecurringRow from '../RecurringRow.svelte';
	import SavingsOptions from '../SavingsOptions.svelte';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	// Steps share this component, so the switch starts on until step 5 is the first one loaded.
	let repeat = $state(untrack(() => data.repeats ?? true));

	const QUESTION = 'font-display font-size-page font-medium tracking-title';
	const KV = 'flex min-h-12 items-center justify-between gap-3';
	const DT = 'font-medium text-muted-foreground';
	const DD = 'm-0 font-medium tabular-nums';
	// The last figure, what is left for spending, reads in full contrast.
	const SUM = 'm-0 font-semibold text-foreground tabular-nums';
</script>

<svelte:head>
	<title>{es.ui.docTitle(es.plan.setup.title)}</title>
</svelte:head>

<!-- Cancelar (step 1) or Atrás, and Siguiente/Guardar: steps replace each other in the history. -->
{#snippet bar(submitLabel: string, nextHref?: string)}
	{@const backHref = resolve((data.step === 1 ? '/plan' : setupStepHref(data.step - 1)) as '')}
	<!-- Pinned to the bottom of the viewport: Cancelar/Atrás 1 : Siguiente 2. -->
	<div
		class="sticky bottom-0 z-2 -mx-gutter mt-auto flex gap-3 bg-background px-gutter pt-3 pb-safe-bottom-sm shadow-bar-top"
	>
		<Button href={backHref} onclick={upOnClick(backHref)} variant="outline" class="min-w-0 flex-1">
			{data.step === 1 ? es.ui.cancel : es.plan.setup.prev}
		</Button>
		{#if nextHref}
			<Button
				href={resolve(nextHref as '')}
				data-sveltekit-replacestate
				onclick={markReplace}
				class="min-w-0 flex-2"
			>
				{submitLabel}
			</Button>
		{:else}
			<Button type="submit" class="min-w-0 flex-2">{submitLabel}</Button>
		{/if}
	</div>
{/snippet}

{#snippet question()}
	<h1 class={QUESTION}>{es.plan.setup.questions[data.step - 1]}</h1>
{/snippet}

<!-- No header on this screen: the progress bar starts the page. The footer sits at the bottom of the
     screen, like the canvas (no tab bar here, so the root takes back the layout's bottom padding);
     step forms grow so their footer can drop too. -->
<div class="-mb-page-end flex min-h-dvh flex-col gap-4 pt-safe-top pb-wizard-end">
	<ol
		class="m-0 grid list-none auto-cols-fr grid-flow-col gap-1 p-0"
		aria-label={es.plan.setup.steps}
	>
		{#each es.plan.setup.questions as label, i (label)}
			<li
				class={['h-1 rounded-xs', i + 1 <= data.step ? 'bg-primary' : 'bg-muted']}
				aria-current={i + 1 === data.step ? 'step' : undefined}
			>
				<span class="sr-only">{i + 1}. {label}</span>
			</li>
		{/each}
	</ol>
	<SectionLabel as="p" text={es.plan.setup.progress(data.step, WIZARD_STEPS.length)} />

	{#if data.step === 1 || data.step === 2}
		{@const income = data.step === 1}
		{@const ruleHref = `/plan/recurring/new?type=${income ? 'income' : 'outcome'}`}
		{@render question()}
		<section class="group">
			<SectionLabel
				as="h3"
				text={income ? es.plan.recurring.incomeTitle : es.plan.recurring.outcomeTitle}
				action={{
					href: resolve(ruleHref as ''),
					label: income ? es.plan.recurring.newIncome : es.plan.recurring.newOutcome
				}}
			/>
			<Group>
				{#each data.active as r (r.id)}
					<RecurringRow row={r} />
				{:else}
					<p class="px-4 py-3 text-muted-foreground">
						{income ? es.plan.recurring.noIncomes : es.plan.recurring.noOutcomes}
					</p>
				{/each}
			</Group>
			{#if data.active.length}
				<p class="flex justify-between px-1 pt-3 font-semibold tabular-nums">
					<span>{es.plan.setup.total}</span>
					<Amount
						cents={income ? data.total : -data.total}
						currency={PLAN_CURRENCY}
						tone={income ? 'income' : 'expense'}
					/>
				</p>
			{/if}
		</section>
		{#if data.inactive.length}
			<SectionLabel as="h3" text={es.plan.recurring.inactiveTitle} />
			<Group>
				{#each data.inactive as r (r.id)}
					<RecurringRow row={r} />
				{/each}
			</Group>
		{/if}
		{#if data.suggestions.length}
			<SectionLabel as="h3" text={es.plan.setup.suggestionsTitle} />
			<p class="font-size-sm text-muted-foreground">{es.plan.setup.suggestionsHint}</p>
			<Group>
				{#each data.suggestions as s (s.id)}
					{@const href = `/plan/recurring/new?type=outcome&suggestion=${s.id}`}
					{#snippet value()}
						<Amount cents={-s.amount} currency={s.currency} tone="expense" />
					{/snippet}
					<Row
						href={resolve(href as '')}
						glyph={{ category: null }}
						title={s.description}
						trailing={value}
						subtitle={es.plan.recurring.meta(s.dayOfMonth, s.accountName)}
					/>
				{/each}
			</Group>
		{/if}
		{@render bar(es.plan.setup.next, setupStepHref(data.step + 1))}
	{:else if data.step === 3}
		{@render question()}
		<form
			method="POST"
			action="?/savings"
			use:enhance={() => (input) => followRedirect(input, { reset: false })}
			class="flex flex-1 flex-col gap-4"
			novalidate
		>
			<SavingsOptions
				currency={PLAN_CURRENCY}
				income={data.income}
				initial={data.savings}
				error={form?.errors?.form}
			/>
			{@render bar(es.plan.setup.next)}
		</form>
	{:else if data.step === 4}
		{@render question()}
		{#if data.canSuggest}
			<form
				method="POST"
				action="?/suggested"
				use:enhance={() => followRedirect}
				class="flex flex-1"
			>
				<Button type="submit" variant="outline" class="w-full">{es.plan.setup.useSuggested}</Button>
			</form>
		{/if}
		<section class="group">
			<SectionLabel
				as="h3"
				text={es.plan.limits.title}
				action={{
					href: resolve('plan/limits/new'),
					label: es.plan.limits.new
				}}
			/>
			<LimitList limits={data.limits} />
		</section>
		{@render bar(es.plan.setup.next, setupStepHref(wizardStep('summary')))}
	{:else}
		{@const s = data.summary!}
		<h1 class={QUESTION}>
			{es.plan.setup.summaryTitle(es.plan.setup.questions[data.step - 1], data.monthName ?? '')}
		</h1>
		<dl
			class="figures m-0 rounded-card border border-card-edge bg-card px-5 font-size-sm shadow-card"
		>
			<div class={KV}>
				<dt class={DT}>{es.plan.income}</dt>
				<dd class={DD}>
					<Amount cents={s.income} currency={PLAN_CURRENCY} tone="income" />
				</dd>
			</div>
			<div class={KV}>
				<dt class={DT}>{es.plan.bills}</dt>
				<dd class={DD}>
					<Amount cents={-s.bills} currency={PLAN_CURRENCY} tone="expense" />
				</dd>
			</div>
			<div class={KV}>
				<dt class={DT}>{es.plan.savings.title}</dt>
				<dd class={DD}><Amount cents={s.savings} currency={PLAN_CURRENCY} /></dd>
			</div>
			{#each s.limits as l (l.categoryId)}
				<div class={KV}>
					<dt class={DT}>{es.plan.setup.limitOf(l.name)}</dt>
					<dd class={DD}><Amount cents={l.amount} currency={l.currency} tone="expense" /></dd>
				</div>
			{:else}
				<div class={KV}>
					<dt class={DT}>{es.plan.limits.title}</dt>
					<dd class={DD}>{es.plan.setup.noLimits}</dd>
				</div>
			{/each}
			<div class={KV}>
				<dt class={SUM}>{es.plan.setup.forSpending}</dt>
				<dd class={SUM}><Amount cents={s.forSpending} currency={PLAN_CURRENCY} /></dd>
			</div>
		</dl>
		{#if s.forSpending < 0}
			<!-- A warning, not an error: muted box, alert icon in the text colour. -->
			<p class="flex items-center gap-2 rounded-lg bg-muted px-4 py-3 font-size-sm font-medium">
				<Icon name="alert" size="sm" />{es.plan.setup.overBudget}
			</p>
		{/if}
		<form
			method="POST"
			action="?/finish"
			use:enhance={() => (input) => followRedirect(input)}
			class="flex flex-1 flex-col gap-4"
		>
			<Group>
				<Row title={es.plan.setup.repeat} labelFor="repeat">
					{#snippet trailing()}
						<Toggle id="repeat" name="repeat" bind:checked={repeat} describedby="repeat-note" />
					{/snippet}
				</Row>
			</Group>
			<p id="repeat-note" class="font-size-sm text-muted-foreground">
				{repeat ? es.plan.setup.repeatOn : es.plan.setup.repeatOff(data.monthName ?? '')}
			</p>
			{@render bar(es.ui.save)}
		</form>
	{/if}
</div>
