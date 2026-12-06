<script lang="ts">
	import { untrack } from 'svelte';
	import { resolve } from '$app/paths';
	import { autosave } from '#lib/autosave.ts';
	import { toneOf } from '#lib/appearance.ts';
	import { es } from '#lib/copy/es.ts';
	import { formatAmountInput, formatMoney } from '#lib/money.ts';
	import { limitPace, limitPercent } from '#lib/plan.ts';
	import ConfirmDialog from '#lib/components/ConfirmDialog.svelte';
	import { closeAfterDelete, formScreen } from '#lib/components/forms/form-enhance.ts';
	import Amount from '#lib/components/base/Amount.svelte';
	import Glyph from '#lib/components/base/Glyph.svelte';
	import Group from '#lib/components/base/Group.svelte';
	import InlineText from '#lib/components/InlineText.svelte';
	import Meter from '#lib/components/base/Meter.svelte';
	import Row from '#lib/components/base/Row.svelte';
	import type { PageData } from './$types';

	/**
	 * A category limit's detail and edit in one, as a drawer over the plan (shallow route): the amount
	 * changes on tap and saves on its own (`?/update`) with a Deshacer toast; "Usar promedio" saves the
	 * same way. Eliminar sits below, behind a confirm.
	 */
	let { data }: { data: PageData } = $props();

	const screen = formScreen();
	const currency = $derived(data.currency);
	const path = $derived(resolve(`/plan/limits/${data.category.id}` as ''));

	// The limit in cents: set by a save or an undo (the preloaded drawer data does not reload).
	let cents = $state<number | null>(untrack(() => data.progress?.amount ?? null));
	const spent = $derived(data.progress?.spent ?? 0);
	const amountText = $derived(cents === null ? data.amount : formatAmountInput(cents, currency));
	const limit = $derived(cents ?? data.progress?.amount ?? 0);
	const pace = $derived(limitPace(spent, limit, data.elapsedShare));
	const pct = $derived(Math.min(100, limitPercent(spent, limit)));
	const tone = $derived(
		pace.over ? 'expense' : pace.fast ? 'warning' : toneOf(data.category.color)
	);

	let error = $state('');
	let deleteOpen = $state(false);

	async function save(next: string): Promise<string | null> {
		if (next === amountText) return null;
		error = '';
		// A failure shows under the amount (InlineText keeps the old value and the message).
		return autosave<{ amount: number }>({
			path: `${path}?/update`,
			fields: { amount: next },
			previous: { amount: amountText },
			apply: (res) => (cents = res.amount)
		});
	}

	/** The delete's answer: a redirect closes the drawer. */
	const deleted = closeAfterDelete(
		() => screen.onclose?.(),
		() => (error = es.plan.limits.delete.failed)
	);
</script>

<div class="detail">
	<div class="hero">
		<Glyph icon={data.category.icon} tone={toneOf(data.category.color)} size="hero" />
		<p class="name">{data.category.name}</p>
		<Amount size="hero" as="p" cents={spent} {currency} tone="expense" />
		<p class="of">{es.plan.limits.of(formatMoney(limit, currency))}</p>
		<Meter
			percent={pct}
			{tone}
			label={es.plan.limits.meterLabel(data.category.name)}
			valueText={es.plan.limits.meterValue(
				formatMoney(spent, currency),
				formatMoney(limit, currency)
			)}
		/>
	</div>

	<Group>
		<Row title={es.plan.limits.limit} glyph={{ icon: 'gauge', tone: 'neutral' }}>
			{#snippet trailing()}
				<InlineText
					label={es.plan.limits.amountLabel}
					inputmode="decimal"
					amount
					value={amountText}
					onsave={save}
				>
					{#snippet display()}<Amount cents={limit} {currency} tone="expense" />{/snippet}
				</InlineText>
			{/snippet}
		</Row>
		<Row readonly title={es.ui.category} glyph={{ icon: 'tag', tone: 'neutral' }}>
			{#snippet trailing()}
				<span class="cat">
					<Glyph icon={data.category.icon} tone={toneOf(data.category.color)} size="chip" />
					<span class="cat-name">{data.category.name}</span>
				</span>
			{/snippet}
		</Row>
		{#if data.suggested > 0 && data.suggested !== limit}
			<Row
				title={es.plan.limits.average}
				glyph={{ icon: 'chart', tone: 'neutral' }}
				chevron={false}
				onclick={async () => {
					const err = await save(formatAmountInput(data.suggested, currency));
					if (err) error = err;
				}}
			>
				{#snippet trailing()}<span class="avg">
						{formatMoney(data.suggested, currency)}
					</span>{/snippet}
			</Row>
		{/if}
	</Group>

	{#if error}<p class="error" role="alert">{error}</p>{/if}

	<Group>
		<Row
			danger
			glyph={{ icon: 'trash' }}
			title={es.lifecycle.delete}
			onclick={() => (deleteOpen = true)}
		/>
	</Group>
	<ConfirmDialog
		bind:open={deleteOpen}
		title={es.plan.limits.delete.title}
		confirmLabel={es.lifecycle.delete}
		action={`${path}?/delete`}
		closeOnFailure
		ondone={deleted}
	>
		{es.plan.limits.delete.body}
	</ConfirmDialog>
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

	.hero > :global(.amount) {
		align-self: stretch;
	}

	.name,
	.of {
		margin: 0;
		color: var(--text-muted);
	}

	.of {
		font-size: var(--font-size-sm);
	}

	.cat {
		display: inline-flex;
		align-items: center;
		gap: var(--space-2);
		min-width: 0;
	}

	.avg {
		color: var(--text-muted);
	}

	.cat-name {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.error {
		margin: 0;
		color: var(--negative);
		font-size: var(--font-size-sm);
		text-align: center;
	}
</style>
