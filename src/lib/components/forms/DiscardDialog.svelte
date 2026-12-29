<script lang="ts">
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import { es } from '#lib/copy/es.ts';
	import type { DiscardGuard } from './discard.svelte.ts';

	/** "¿Descartar los cambios?", opened by `guard` when a form with unsaved changes is about to close. */
	let { guard }: { guard: DiscardGuard } = $props();
</script>

<AlertDialog.Root bind:open={guard.asking}>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>{es.ui.discard.title}</AlertDialog.Title>
			<AlertDialog.Description>{es.ui.discard.body}</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel type="button">{es.ui.discard.keep}</AlertDialog.Cancel>
			<AlertDialog.Action type="button" variant="danger" onclick={() => guard.discard()}>
				{es.ui.discard.confirm}
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
