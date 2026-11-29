<script lang="ts">
	import { toast } from 'svelte-sonner';
	import type { ActionResult } from '$app/forms';
	import { refreshAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { ALREADY_REVIEWED } from '#lib/imports.ts';
	import ConfirmDialog from '#lib/components/ConfirmDialog.svelte';
	import FormScreen from '#lib/components/forms/FormScreen.svelte';
	import { es } from '#lib/copy/es.ts';
	import { importDoneOf, type ImportDone } from '#lib/toast-flags.ts';
	import ImportItemForm from './ImportItemForm.svelte';
	import type { PageData } from './$types';

	let { data, onclose }: { data: PageData; onclose: () => void } = $props();

	const t = es.imports;

	async function done(result: ImportDone) {
		await refreshAll();
		onclose();
		if (result === 'stale') toast.info(ALREADY_REVIEWED);
		else toast.success(result === 'approved' ? t.inbox.approved : t.inbox.rejected);
	}

	/** The discard's answer (this drawer closes itself instead of following the redirect). */
	function discarded(_type: string, r: ActionResult) {
		if (r.type !== 'redirect') return void toast.error(t.review.discardFailed);
		void done(importDoneOf(r.location));
	}
</script>

{#snippet discard()}
	<ConfirmDialog
		triggerIcon="trash"
		triggerLabel={t.review.discard}
		title={t.review.discardTitle}
		confirmLabel={t.review.discard}
		action="{resolve(`imports/${data.item.id}`)}?/reject"
		closeOnFailure
		ondone={discarded}
	>
		{t.review.discardBody}
	</ConfirmDialog>
{/snippet}

<FormScreen title={t.review.title} {onclose} drawerProps={{ hideTitle: true, action: discard }}>
	<ImportItemForm {data} ondone={done} />
</FormScreen>
