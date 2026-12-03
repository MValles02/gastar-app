<script lang="ts">
	import Group from '#lib/components/base/Group.svelte';
	import Row from '#lib/components/base/Row.svelte';
	import { hydrated } from '#lib/hydrated.svelte.ts';
	import { toast } from 'svelte-sonner';
	import { resolve } from '$app/paths';
	import { enhance } from '$app/forms';
	import EmptyState from '#lib/components/base/EmptyState.svelte';
	import Amount from '#lib/components/base/Amount.svelte';
	import Header from '#lib/components/base/Header.svelte';
	import CircleButton from '#lib/components/base/CircleButton.svelte';
	import { es } from '#lib/copy/es.ts';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	const t = es.imports.auto;

	// Without JavaScript there is no toast: the action's answer shows as a status line instead.
	const ready = hydrated();
	const noJsMessage = $derived(
		form && 'message' in form ? form.message : form && 'undoneId' in form ? t.undone : null
	);
</script>

<svelte:head>
	<title>{es.ui.docTitle(t.title)}</title>
</svelte:head>

<Header title={t.title} back={{ href: resolve('imports'), label: t.back }} />

<div class="page">
	{#if noJsMessage && !ready.current}<p role="status">{noJsMessage}</p>{/if}

	{#if data.items.length === 0}
		<EmptyState icon="movements" text={t.empty} />
	{:else}
		<Group aria-label={t.title}>
			{#each data.items as item (item.id)}
				{#snippet value()}
					<Amount
						cents={item.amount}
						currency={item.currency}
						tone={item.isCredit ? 'income' : 'expense'}
					/>
				{/snippet}
				{#snippet side()}
					<form
						method="POST"
						action="?/undo"
						use:enhance={() =>
							async ({ result, update }) => {
								if (result.type === 'success') toast.success(t.undone);
								else
									toast.error(
										(result.type === 'failure' &&
											(result.data as { message?: string } | undefined)?.message) ||
											es.imports.errors.undoFailed
									);
								await update();
							}}
					>
						<input type="hidden" name="id" value={item.id} />
						<CircleButton type="submit" icon="undo" label={t.undo(item.title)} />
					</form>
				{/snippet}
				<Row
					glyph={item.look ? { category: item.look } : { icon: 'transfer', tone: 'transfer' }}
					title={item.title}
					subtitle={item.target ? t.meta(item.target, item.date) : item.date}
					trailing={value}
					action={side}
				/>
			{/each}
		</Group>
	{/if}
</div>

<style>
	.page {
		display: flex;
		flex-direction: column;
		gap: var(--space-5);
	}
</style>
