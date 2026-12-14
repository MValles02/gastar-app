<script lang="ts">
	import { toast } from 'svelte-sonner';
	import type { ActionResult } from '$app/forms';
	import { resolve } from '$app/paths';
	import { ALREADY_REVIEWED } from '#lib/imports.ts';
	import DangerRow from '#lib/components/DangerRow.svelte';
	import Group from '#lib/components/base/Group.svelte';
	import FormScreen from '#lib/components/forms/FormScreen.svelte';
	import { closeAfterSave } from '#lib/components/forms/form-enhance.ts';
	import { es } from '#lib/copy/es.ts';
	import { importDoneOf, type ImportDone } from '#lib/toast-flags.ts';
	import ImportItemForm from './ImportItemForm.svelte';
	import type { PageData } from './$types';

	let { data, onclose }: { data: PageData; onclose: () => void } = $props();

	const t = es.imports;

	const DONE = { approved: t.inbox.approved, rejected: t.inbox.rejected, stale: ALREADY_REVIEWED };
	const done = (result: ImportDone) => closeAfterSave(onclose, DONE[result])();

	/** The discard's answer (this drawer closes itself instead of following the redirect). */
	function discarded(_type: string, r: ActionResult) {
		if (r.type !== 'redirect') return void toast.error(t.review.discardFailed);
		void done(importDoneOf(r.location));
	}
</script>

<FormScreen title={t.review.title} {onclose}>
	<ImportItemForm {data} ondone={done} />
	<div class="discard">
		<Group>
			<DangerRow
				title={t.review.discard}
				confirmTitle={t.review.discardTitle}
				action="{resolve(`imports/${data.item.id}`)}?/reject"
				closeOnFailure
				ondone={discarded}
			>
				{t.review.discardBody}
			</DangerRow>
		</Group>
	</div>
</FormScreen>

<style>
	.discard {
		margin-top: var(--space-4);
	}
</style>
