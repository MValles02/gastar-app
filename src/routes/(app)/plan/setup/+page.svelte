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
</script>

<svelte:head>
	<title>{es.ui.docTitle(es.plan.setup.title)}</title>
</svelte:head>

<!-- Cancelar (step 1) or Atrás, and Siguiente/Guardar: steps replace each other in the history. -->
{#snippet bar(submitLabel: string, nextHref?: string)}
	{@const backHref = resolve((data.step === 1 ? '/plan' : setupStepHref(data.step - 1)) as '')}
	<div class="bar">
		<Button href={backHref} onclick={upOnClick(backHref)} variant="outline" class="action">
			{data.step === 1 ? es.ui.cancel : es.plan.setup.prev}
		</Button>
		{#if nextHref}
			<Button
				href={resolve(nextHref as '')}
				data-sveltekit-replacestate
				onclick={markReplace}
				class="action"
			>
				{submitLabel}
			</Button>
		{:else}
			<Button type="submit" class="action">{submitLabel}</Button>
		{/if}
	</div>
{/snippet}

{#snippet question()}
	<h1 class="question">{es.plan.setup.questions[data.step - 1]}</h1>
{/snippet}

<div class="wizard root">
	<ol class="steps" aria-label={es.plan.setup.steps}>
		{#each es.plan.setup.questions as label, i (label)}
			<li
				class:done={i + 1 < data.step}
				class:current={i + 1 === data.step}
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
					<p class="empty">{income ? es.plan.recurring.noIncomes : es.plan.recurring.noOutcomes}</p>
				{/each}
			</Group>
			{#if data.active.length}
				<p class="total">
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
			<p class="muted small">{es.plan.setup.suggestionsHint}</p>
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
			class="wizard"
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
			<form method="POST" action="?/suggested" use:enhance={() => followRedirect} class="suggest">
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
		<h1 class="question">
			{es.plan.setup.summaryTitle(es.plan.setup.questions[data.step - 1], data.monthName ?? '')}
		</h1>
		<dl class="figures">
			<div class="kv">
				<dt>{es.plan.income}</dt>
				<dd>
					<Amount cents={s.income} currency={PLAN_CURRENCY} tone="income" />
				</dd>
			</div>
			<div class="kv">
				<dt>{es.plan.bills}</dt>
				<dd>
					<Amount cents={-s.bills} currency={PLAN_CURRENCY} tone="expense" />
				</dd>
			</div>
			<div class="kv">
				<dt>{es.plan.savings.title}</dt>
				<dd><Amount cents={s.savings} currency={PLAN_CURRENCY} /></dd>
			</div>
			{#each s.limits as l (l.categoryId)}
				<div class="kv">
					<dt>{es.plan.setup.limitOf(l.name)}</dt>
					<dd><Amount cents={l.amount} currency={l.currency} tone="expense" /></dd>
				</div>
			{:else}
				<div class="kv">
					<dt>{es.plan.limits.title}</dt>
					<dd>{es.plan.setup.noLimits}</dd>
				</div>
			{/each}
			<div class="kv sum">
				<dt>{es.plan.setup.forSpending}</dt>
				<dd><Amount cents={s.forSpending} currency={PLAN_CURRENCY} /></dd>
			</div>
		</dl>
		{#if s.forSpending < 0}
			<p class="warn">
				<Icon name="alert" size="sm" />{es.plan.setup.overBudget}
			</p>
		{/if}
		<form
			method="POST"
			action="?/finish"
			use:enhance={() => (input) => followRedirect(input)}
			class="wizard"
		>
			<Group>
				<Row title={es.plan.setup.repeat} labelFor="repeat">
					{#snippet trailing()}
						<Toggle id="repeat" name="repeat" bind:checked={repeat} describedby="repeat-note" />
					{/snippet}
				</Row>
			</Group>
			<p id="repeat-note" class="muted small">
				{repeat ? es.plan.setup.repeatOn : es.plan.setup.repeatOff(data.monthName ?? '')}
			</p>
			{@render bar(es.ui.save)}
		</form>
	{/if}
</div>

<style>
	.wizard {
		display: flex;
		flex-direction: column;
		gap: var(--space-4);
	}

	/* No header on this screen: the progress bar starts the page. */
	.root {
		padding-top: calc(var(--space-4) + env(safe-area-inset-top));
	}

	/* The footer sits at the bottom of the screen, 30px up, like the canvas (no tab bar here, so the
	   root takes back .content's bottom padding, see (app)/+layout.svelte). Step forms grow so
	   their footer can drop too. */
	.root {
		box-sizing: border-box;
		min-height: 100dvh;
		margin-bottom: calc(-1 * (var(--space-8) + 4.5rem + env(safe-area-inset-bottom)));
		padding-bottom: calc(18px + env(safe-area-inset-bottom));
	}

	.root > form {
		flex: 1;
	}

	/* Pinned to the bottom of the viewport: Cancelar/Atrás 1 : Siguiente 2. */
	.bar {
		position: sticky;
		bottom: 0;
		z-index: 2;
		display: flex;
		gap: var(--space-3);
		margin: auto calc(var(--gutter) * -1) 0;
		padding: var(--space-3) var(--gutter) calc(var(--space-3) + env(safe-area-inset-bottom));
		background: var(--color-background);
		box-shadow: 0 -1px 0 var(--color-border);
	}

	.bar :global(.action) {
		flex: 1 1 0;
		min-width: 0;
	}

	.bar :global(.action:last-child) {
		flex-grow: 2;
	}

	.question {
		font-family: var(--font-display);
		font-size: var(--text-page);
		font-weight: 500;
		letter-spacing: -0.015em;
		line-height: 1.2;
	}

	.steps {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		/* One equal column per step. */
		grid-auto-flow: column;
		grid-auto-columns: 1fr;
		gap: 4px;
	}

	.steps li {
		height: 4px;
		border-radius: 2px;
		background: var(--color-muted);
	}

	.steps .done,
	.steps .current {
		background: var(--color-primary);
	}

	/* A warning, not an error: muted box, alert icon in the text colour. */
	.warn {
		display: flex;
		align-items: center;
		gap: var(--space-2);
		padding: var(--space-3) var(--space-4);
		border-radius: var(--radius);
		background: var(--color-muted);
		font-size: var(--text-sm);
		font-weight: 500;
	}

	.muted {
		color: var(--color-muted-foreground);
	}

	.small {
		font-size: var(--text-sm);
	}

	.suggest {
		display: flex;
	}

	.empty {
		padding: var(--space-3) var(--space-4);
		color: var(--color-muted-foreground);
	}

	.total {
		display: flex;
		justify-content: space-between;
		padding: var(--space-3) var(--space-1) 0;
		font-weight: 600;
		font-variant-numeric: tabular-nums;
	}

	.figures {
		margin: 0;
		padding: 0 1.25rem;
		background: var(--color-card);
		border: 1px solid var(--color-card-edge);
		border-radius: var(--radius-card);
		box-shadow: var(--shadow-card);
		font-size: var(--text-sm);
	}

	.kv {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-3);
		min-height: 3rem;
	}

	.figures dt {
		font-weight: 500;
		color: var(--color-muted-foreground);
	}

	.figures dd {
		margin: 0;
		font-weight: 500;
		font-variant-numeric: tabular-nums;
	}

	.figures .sum dt,
	.figures .sum dd {
		color: var(--color-foreground);
		font-weight: 600;
	}
</style>
