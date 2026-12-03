<script lang="ts">
	import Row from '#lib/components/base/Row.svelte';
	import { toast } from 'svelte-sonner';
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { submitAction } from '#lib/autosave.ts';
	import Amount from '#lib/components/base/Amount.svelte';
	import CircleButton from '#lib/components/base/CircleButton.svelte';
	import type { GlyphSpec } from '#lib/components/base/Glyph.svelte';
	import { es } from '#lib/copy/es.ts';
	import { formatMoney, type Currency } from '#lib/money.ts';
	import { openShallow } from '#lib/open-shallow.ts';
	import { undoToast } from '#lib/undo-toast.ts';

	/**
	 * One pending imported item. The whole row opens its review; a suggested row also has a quick
	 * "Aprobar" (with Deshacer) and an unknown one a "Revisar" shortcut to the same review.
	 */
	let {
		item
	}: {
		item: {
			id: string;
			title: string;
			amount: number;
			currency: Currency;
			isCredit: boolean;
			suggestion: string | null;
			/** The suggestion's category look, a transfer, or null (unknown: neutral question mark). */
			look: { category: { icon: string | null; color: string | null } } | { transfer: true } | null;
			/** Where it came from, only when the inbox mixes sources. */
			source: string | null;
			/** Installment purchase: how many cuotas and the fixed payment amount of each. */
			cuotas: { n: number; amount: number } | null;
		};
	} = $props();

	const href = $derived(resolve(`imports/${item.id}`));
	const open = (e: MouseEvent) => openShallow(e, href, 'importItem');
	const glyph = $derived<GlyphSpec>(
		item.look === null
			? { category: null }
			: 'transfer' in item.look
				? { icon: 'transfer', tone: 'transfer' }
				: { category: item.look.category }
	);
	// Where it came from and the cuotas, after the suggestion (or its absence).
	const meta = $derived(
		[
			item.source,
			item.cuotas &&
				es.imports.inbox.cuotas(item.cuotas.n, formatMoney(item.cuotas.amount, item.currency))
		]
			.filter(Boolean)
			.join(' · ')
	);
	const tail = $derived(meta && ` · ${meta}`);

	async function undo() {
		const r = await submitAction(`${resolve('imports')}?/undoApprove`, { id: item.id });
		if (r.type !== 'success') throw new Error('undo');
	}
</script>

{#snippet subtitle()}
	{#if item.suggestion !== null}{item.suggestion}{:else}<span class="unknown"
			>{es.imports.inbox.unknown}</span
		>{/if}{tail}
{/snippet}

{#snippet value()}
	<Amount
		cents={item.amount}
		currency={item.currency}
		tone={item.isCredit ? 'income' : 'expense'}
	/>
{/snippet}

{#snippet side()}
	{#if item.suggestion === null}
		<!-- The title link is the accessible one; this shortcut only widens the touch target. -->
		<CircleButton
			icon="chevron-right"
			label={es.imports.inbox.review}
			{href}
			onclick={open}
			aria-hidden="true"
			tabindex={-1}
		/>
	{:else}
		<form
			method="POST"
			action="?/approveOne"
			use:enhance={() =>
				async ({ result, update }) => {
					if (result.type === 'success') {
						undoToast(es.imports.inbox.approved, undo);
						await update();
					} else if (result.type === 'failure') {
						toast.error(
							(result.data as { message?: string } | undefined)?.message ??
								es.imports.errors.approveFailed
						);
						await update();
					} else {
						toast.error(es.imports.errors.approveFailed);
					}
				}}
		>
			<input type="hidden" name="id" value={item.id} />
			<CircleButton type="submit" tone="primary" icon="check" label={es.imports.inbox.approve} />
		</form>
	{/if}
{/snippet}

<Row {href} onclick={open} {glyph} title={item.title} {subtitle} trailing={value} action={side} />

<style>
	.unknown {
		color: var(--text-muted);
	}
</style>
