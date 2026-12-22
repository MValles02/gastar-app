<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import Amount from '#lib/components/base/Amount.svelte';
	import CircleButton from '#lib/components/base/CircleButton.svelte';
	import Group from '#lib/components/base/Group.svelte';
	import Row from '#lib/components/base/Row.svelte';
	import { es } from '#lib/copy/es.ts';
	import { shortDay } from '#lib/locale.ts';
	import type { Currency } from '#lib/money.ts';
	import type { PageData } from './$types';

	/**
	 * The account's card purchases the bank has not debited yet and the balance the bank should show, then
	 * each statement not past its due date: "Ya lo pagué", or Pagado with its undo. Without a recent
	 * statement only the row that asks for it.
	 */
	let {
		path,
		pending,
		balance,
		currency,
		reload
	}: {
		/** The detail route, resolved. */
		path: string;
		pending: NonNullable<PageData['cardPending']>;
		balance: number;
		currency: Currency;
		/** Loads the account again. */
		reload: () => Promise<void>;
	} = $props();

	const t = es.accounts.card;
	let saving = $state(false);

	const submit = () => {
		saving = true;
		return async ({ result }: { result: { type: string } }) => {
			if (result.type === 'success') await reload();
			else toast.error(t.failed);
			saving = false;
		};
	};
</script>

{#snippet amount()}
	<Amount cents={pending.amount} {currency} tone={pending.amount < 0 ? 'income' : 'neutral'} />
{/snippet}
{#snippet bank()}
	<Amount cents={balance + pending.amount} {currency} />
{/snippet}

<Group>
	{#if pending.missing.length > 0}
		<Row
			title={t.upload}
			subtitle={t.uploadHint(pending.missing)}
			glyph={{ icon: 'card', tone: 'neutral' }}
			href={resolve('profile/galicia')}
		/>
	{/if}
	{#if pending.amount !== 0}
		<Row title={t.pending} trailing={amount} readonly />
		<!-- Beside a long amount the title wraps instead of being cut. -->
		<Row title={t.bank} trailing={bank} readonly class="[&_.truncate]:whitespace-normal" />
	{/if}
	{#each pending.statements as s (s.id)}
		{@const due = shortDay(s.dueDate, new Date())}
		{#if s.paid}
			{#snippet undo()}
				<form method="POST" action="{path}?/unpayStatement" use:enhance={submit}>
					<input type="hidden" name="id" value={s.id} />
					<CircleButton
						type="submit"
						icon="undo"
						size="sm"
						label={t.undoPaid(s.network)}
						disabled={saving}
					/>
				</form>
			{/snippet}
			<Row
				title={t.statement(s.network)}
				status={{ tone: 'ok', label: t.paid }}
				subtitle={t.due(due)}
				glyph={{ icon: 'card', tone: 'neutral' }}
				action={undo}
			/>
		{:else}
			<li role="listitem">
				<form method="POST" action="{path}?/payStatement" use:enhance={submit}>
					<input type="hidden" name="id" value={s.id} />
					<Row
						item={false}
						submit
						disabled={saving}
						title={t.pay}
						subtitle={t.payHint(s.network, due)}
						glyph={{ icon: 'check', tone: 'neutral' }}
					/>
				</form>
			</li>
		{/if}
	{/each}
</Group>
