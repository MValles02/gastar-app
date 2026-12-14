<script lang="ts">
	import { formError } from '#lib/form.ts';
	import Group from '#lib/components/base/Group.svelte';
	import Row from '#lib/components/base/Row.svelte';
	import { hydrated } from '#lib/hydrated.svelte.ts';
	import { toast } from 'svelte-sonner';
	import { resolve } from '$app/paths';
	import { enhance } from '$app/forms';
	import { afterNavigate, refreshAll } from '$app/navigation';
	import { cardNetworkName, UNMATCHED_FAILED } from '#lib/imports.ts';
	import { stripFlags } from '#lib/nav-stack.svelte.ts';
	import { IMPORT_FLAGS } from '#lib/toast-flags.ts';
	import EmptyState from '#lib/components/base/EmptyState.svelte';
	import ConfirmDialog from '#lib/components/ConfirmDialog.svelte';
	import CircleButton from '#lib/components/base/CircleButton.svelte';
	import SectionLabel from '#lib/components/base/SectionLabel.svelte';
	import Amount from '#lib/components/base/Amount.svelte';
	import { es } from '#lib/copy/es.ts';
	import { shortDay } from '#lib/locale.ts';
	import Header from '#lib/components/base/Header.svelte';
	import ImportRow from './ImportRow.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const t = es.imports.inbox;

	const bulkMessage = $derived.by(() => {
		if (!data.bulk) return null;
		const { approved, skipped } = data.bulk;
		const head = t.bulkApproved(approved);
		return skipped === 0 ? head : `${head} ${t.bulkSkipped(skipped)}`;
	});

	// Without JavaScript there is no toast: the server-rendered status stands in until hydration.
	const ready = hydrated();
	// Toast once per redirect, then strip its flags from the URL so a reload does not toast again.
	const stripDone = () => stripFlags(IMPORT_FLAGS);
	afterNavigate(({ shallow, type }) => {
		if (shallow && type === 'goto') return;
		if (data.bulk && bulkMessage) {
			(data.bulk.skipped === 0 && data.bulk.approved > 0 ? toast.success : toast.info)(bulkMessage);
			stripDone();
		} else if (data.upload && uploadMessage) {
			(data.upload.created > 0 ? toast.success : toast.info)(uploadMessage);
			stripDone();
		}
	});

	// Poll while the lease is held (also a scheduled run found on load): the progress and the list
	// fill in on their own, payments first and the report items when the report lands (1-3 min).
	// refreshAll keeps the review drawer's shallow-route state (invalidateAll would reset it and close it).
	$effect(() => {
		if (!data.running) return;
		const id = setInterval(() => refreshAll(), 2000);
		return () => clearInterval(id);
	});

	// A run seen on this page ends in "Listo"; on a fresh load the last sync time stands alone.
	let watched = $state(false);
	$effect(() => {
		if (data.running) watched = true;
	});

	// After a statement upload: "3 movimientos nuevos, 2 aprobados automáticamente."
	const uploadMessage = $derived(
		data.upload
			? t.uploadMessage(
					t.newLabel(data.upload.created),
					data.upload.auto ? t.autoLabel(data.upload.auto) : null
				)
			: null
	);

	const status = $derived(
		data.needsReconnect
			? t.reconnectMp
			: data.lastError
				? t.syncFailed(data.lastError)
				: watched && data.newItems !== null
					? t.done(
							t.newLabel(data.newItems),
							data.autoApproved ? t.autoLabel(data.autoApproved) : null
						)
					: data.lastRun
						? null
						: t.neverSynced
	);

	// Gmail's failure shows next to Mercado Pago's result, never instead of it.
	const gmailStatus = $derived(data.gmailError ? t.gmailSyncFailed(data.gmailError) : null);

	// The sync line is Mercado Pago's and Gmail's: without a link only the pending items show.
	const linked = $derived(data.mpLinked || data.gmailLinked);
	const unmatchedActions = [
		{
			action: 'discardUnmatched',
			label: t.discard,
			icon: 'close',
			done: t.rejected,
			failed: UNMATCHED_FAILED.discard
		},
		{
			action: 'keepUnmatched',
			label: t.keep,
			icon: 'check',
			done: t.kept,
			failed: UNMATCHED_FAILED.keep
		}
	] as const;
</script>

<svelte:head>
	<title>{es.ui.docTitle(t.title)}</title>
</svelte:head>

{#snippet sync()}
	<span class="sync">
		{#if linked && data.lastRun}<span class="ago">{data.lastRun}</span>{/if}
		{#if linked && !data.needsReconnect}
			<form method="POST" action="?/sync" use:enhance>
				<CircleButton type="submit" icon="refresh" label={t.sync} disabled={data.running} />
			</form>
		{/if}
	</span>
{/snippet}

<Header title={t.title} back={resolve('')} action={sync} />

<div class="page">
	{#if bulkMessage && !ready.current}<p role="status">{bulkMessage}</p>{/if}
	{#if uploadMessage && !data.bulk && !ready.current}<p role="status">
			{uploadMessage}
		</p>{/if}

	{#if data.mpLinked && data.running}
		<p class="status" role="status">{t.syncing}</p>
	{:else if linked}
		<div class="messages">
			{#if status}
				<p class="status" class:error={data.needsReconnect || !!data.lastError} role="status">
					{status}{#if data.needsReconnect}<a
							class="reconnect"
							href={resolve('profile/mercado-pago')}
						>
							{t.reconnect}
						</a>{/if}
				</p>
			{/if}
			{#if gmailStatus}<p class="status error" role="status">{gmailStatus}</p>{/if}
		</div>
	{/if}

	{#if data.unknownCards.length > 0}
		<Group aria-label={t.cardsLabel}>
			{#each data.unknownCards as c (c.network + c.last4)}
				{#snippet pick()}<span class="pick">{t.pickCard}</span>{/snippet}
				<Row
					href={resolve(`profile/gmail/cards/${c.slug}`)}
					glyph={{ icon: 'card', tone: 'warning' }}
					title={t.cardTitle(cardNetworkName(c.network), c.last4)}
					trailing={pick}
				/>
			{/each}
		</Group>
	{/if}

	{#if data.unmatched.length > 0}
		<section aria-labelledby="unmatched-title">
			<SectionLabel id="unmatched-title" text={t.unmatched} />
			<Group>
				{#each data.unmatched as item (item.id)}
					{#snippet value()}
						<Amount cents={item.amount} currency={item.currency} tone="expense" />
					{/snippet}
					{#snippet choices()}
						<span class="choices">
							{#each unmatchedActions as a (a.action)}
								<form
									method="POST"
									action="?/{a.action}"
									use:enhance={() =>
										async ({ result, update }) => {
											if (result.type === 'success') {
												toast.success(a.done);
											} else if (result.type === 'failure') {
												toast.error(formError(result.data) ?? a.failed);
											} else {
												toast.error(a.failed);
											}
											await update();
										}}
								>
									<input type="hidden" name="id" value={item.id} />
									<CircleButton type="submit" icon={a.icon} label={a.label} />
								</form>
							{/each}
						</span>
					{/snippet}
					<Row
						title={item.title}
						subtitle={shortDay(item.day, new Date())}
						trailing={value}
						action={choices}
					/>
				{/each}
			</Group>
		</section>
	{/if}

	{#if data.groups.length === 0}
		<EmptyState icon="movements" text={t.empty} />
	{:else}
		<div class="groups">
			{#each data.groups as g (g.day)}
				<section aria-labelledby="day-{g.day}">
					<SectionLabel id="day-{g.day}" text={g.heading} />
					<Group>
						{#each g.items as item (item.id)}
							<ImportRow {item} />
						{/each}
					</Group>
				</section>
			{/each}
		</div>
	{/if}

	{#if data.auto.length > 0}
		<!-- What already counted, one tap away from undoing it. -->
		<section aria-labelledby="auto-title">
			<SectionLabel id="auto-title" text={es.imports.auto.title} />
			<Group>
				{#each data.auto as item (item.id)}
					{#snippet value()}
						<Amount
							cents={item.amount}
							currency={item.currency}
							tone={item.isCredit ? 'income' : 'expense'}
						/>
					{/snippet}
					{#snippet undo()}
						<form
							method="POST"
							action="?/undoApprove"
							use:enhance={() =>
								async ({ result, update }) => {
									if (result.type === 'success') toast.success(es.imports.auto.undone);
									else
										toast.error(
											(result.type === 'failure' && formError(result.data)) ||
												es.imports.errors.undoFailed
										);
									await update();
								}}
						>
							<input type="hidden" name="id" value={item.id} />
							<CircleButton type="submit" icon="undo" label={es.imports.auto.undo(item.title)} />
						</form>
					{/snippet}
					<Row
						glyph={item.look ? { category: item.look } : { icon: 'transfer', tone: 'transfer' }}
						title={item.title}
						subtitle={item.target ? es.imports.auto.meta(item.target, item.date) : item.date}
						trailing={value}
						action={undo}
					/>
				{/each}
			</Group>
		</section>
	{/if}

	{#if data.suggested > 0}
		<ConfirmDialog
			triggerLabel={t.approveSuggested(data.suggested)}
			triggerVariant="default"
			triggerClass="w-full"
			title={t.approveSuggestedTitle(data.suggested)}
			confirmLabel={t.approve}
			confirmVariant="default"
			action="?/approveSuggested"
		>
			{t.approveSuggestedBody}
		</ConfirmDialog>
	{/if}
</div>

<style>
	.page {
		display: flex;
		flex-direction: column;
		gap: var(--space-5);
	}

	.messages {
		display: flex;
		flex-direction: column;
		gap: var(--space-1);
		padding-inline: var(--space-4);
	}

	/* One quiet line: muted, red when something failed. */
	.status {
		margin: 0;
		color: var(--color-muted-foreground);
		font-size: var(--text-sm);
	}

	.sync {
		display: flex;
		align-items: center;
		gap: var(--space-2);
	}

	.ago {
		color: var(--color-muted-foreground);
		font-size: var(--text-xs);
	}

	.page > .status {
		padding-inline: var(--space-4);
	}

	.status.error {
		color: var(--color-destructive);
	}

	.reconnect {
		margin-inline-start: var(--space-1);
		color: var(--color-link);
		font-weight: 500;
	}

	.pick {
		color: var(--color-muted-foreground);
	}

	/* An alert without a statement line: Descartar and Dejar side by side. */
	.choices {
		display: flex;
		gap: var(--space-2);
	}

	.groups {
		display: flex;
		flex-direction: column;
		gap: var(--space-5);
	}
</style>
