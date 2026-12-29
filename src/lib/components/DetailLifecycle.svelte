<script lang="ts">
	import { enhance } from '$app/forms';
	import { goto, refreshAll } from '$app/navigation';
	import { isModifiedClick, openShallow } from '#lib/open-shallow.ts';
	import ConfirmDialog from '#lib/components/ConfirmDialog.svelte';
	import DangerRow from '#lib/components/DangerRow.svelte';
	import FieldError from '#lib/components/base/FieldError.svelte';
	import Group from '#lib/components/base/Group.svelte';
	import Row from '#lib/components/base/Row.svelte';
	import { closeAfterDelete, formScreen } from '#lib/components/forms/form-enhance.ts';
	import type { IconName } from '#lib/components/Icon.svelte';
	import { es } from '#lib/copy/es.ts';

	/**
	 * A detail screen's bottom: the action's error, a muted note, then one group of rows: Movimientos
	 * (`movementsHref`, a link), Archivar (behind a confirm) / Desarchivar (a plain enhanced post, so it
	 * works without JS; `archiveIcon` / `unarchiveIcon` override their glyphs) and, last in the same group, Eliminar
	 * (a danger row behind a confirm). Each screen passes its own copy;
	 * `actions` overrides the action paths.
	 *
	 * As a drawer (the enclosing FormScreen says so) the actions post to `path` (the URL stays the list's),
	 * an archive change reloads the drawer in place (`sheet` is its shallow-route key), a delete closes it
	 * and Movimientos replaces the drawer's history entry with the movements list.
	 */
	let {
		path,
		sheet,
		can,
		messages,
		actions,
		formError,
		note,
		movementsHref,
		archiveIcon = 'archive',
		unarchiveIcon = 'archive-restore'
	}: {
		/** The detail route, resolved: the actions' base and the drawer's reload target. */
		path: string;
		sheet: keyof App.PageState;
		can: { canArchive: boolean; canUnarchive: boolean; canDelete: boolean };
		/** The archive copy is needed only where it can be archived. */
		messages: {
			archive?: string;
			archiveTitle?: string;
			archiveBody?: string;
			unarchive?: string;
			deleteTitle: string;
			/** Default: "Esta acción no se puede deshacer." */
			deleteBody?: string;
		};
		actions?: { archive?: string; unarchive?: string; delete?: string };
		/** Page: the failed action's message (`form.formError`). */
		formError?: string | null;
		note?: string | null;
		movementsHref?: string;
		/** Glyph of the Archivar row (a rule pauses instead). */
		archiveIcon?: IconName;
		/** Glyph of the Desarchivar row. */
		unarchiveIcon?: IconName;
	} = $props();

	const screen = formScreen();
	const drawer = screen.variant === 'drawer';
	const onclose = () => screen.onclose?.();

	let failed = $state('');
	let archiveOpen = $state(false);
	let unarchiving = $state(false);
	const error = $derived(failed || formError);

	/** Drawer: an archive change's answer. Success reloads the list behind, then this drawer's data. */
	async function changed(type: string) {
		if (type !== 'success') return void (failed = es.lifecycle.error);
		failed = '';
		await refreshAll();
		await openShallow(null, path, sheet, { replace: true });
	}

	const deleted = closeAfterDelete(onclose, () => (failed = es.lifecycle.deleteError));

	function viewMovements(e: MouseEvent) {
		if (!drawer || !movementsHref || isModifiedClick(e)) return;
		e.preventDefault();
		const href = movementsHref;
		screen.guard?.leave(() => void leaveTo(href));
	}

	async function leaveTo(href: string) {
		// Close first (pops the drawer's shallow entry), then push the list: back returns to the screen
		// the drawer was opened from. Replacing the shallow entry instead would keep its navigation index,
		// and back would then change the URL without leaving the movements list.
		const popped = new Promise((r) => addEventListener('popstate', r, { once: true }));
		onclose();
		await popped;
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- callers pass a resolved href
		await goto(href);
	}
</script>

<FieldError message={error} />

{#if note}<p class="text-center font-size-sm text-muted-foreground">{note}</p>{/if}

{#if movementsHref || can.canArchive || can.canUnarchive || can.canDelete}
	<Group>
		{#if movementsHref}
			<Row
				title={es.lifecycle.movements}
				glyph={{ icon: 'movements', tone: 'neutral' }}
				href={movementsHref}
				onclick={viewMovements}
			/>
		{/if}
		{#if can.canArchive}
			<Row
				title={messages.archive ?? ''}
				glyph={{ icon: archiveIcon, tone: 'neutral' }}
				onclick={() => (archiveOpen = true)}
			/>
		{/if}
		{#if can.canUnarchive}
			<li role="listitem">
				<form
					method="POST"
					action={actions?.unarchive ?? `${path}?/unarchive`}
					use:enhance={() => {
						unarchiving = true;
						return async ({ result, update }) => {
							await (drawer ? changed(result.type) : update());
							unarchiving = false;
						};
					}}
				>
					<Row
						item={false}
						submit
						disabled={unarchiving}
						title={messages.unarchive ?? ''}
						glyph={{ icon: unarchiveIcon, tone: 'neutral' }}
					/>
				</form>
			</li>
		{/if}
		{#if can.canDelete}
			<DangerRow
				title={es.ui.delete}
				confirmTitle={messages.deleteTitle}
				action={actions?.delete ?? `${path}?/delete`}
				closeOnFailure={drawer}
				ondone={drawer ? deleted : undefined}
			>
				{messages.deleteBody ?? es.ui.cannotUndo}
			</DangerRow>
		{/if}
	</Group>
{/if}

{#if can.canArchive}
	<ConfirmDialog
		bind:open={archiveOpen}
		title={messages.archiveTitle ?? ''}
		confirmLabel={messages.archive ?? ''}
		confirmVariant="default"
		action={actions?.archive ?? `${path}?/archive`}
		closeOnFailure
		ondone={drawer ? changed : undefined}
	>
		{messages.archiveBody}
	</ConfirmDialog>
{/if}
