<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ActionResult } from '$app/forms';
	import ConfirmDialog from '#lib/components/ConfirmDialog.svelte';
	import Row from '#lib/components/base/Row.svelte';
	import type { IconName } from '#lib/components/Icon.svelte';
	import { hydrated } from '#lib/hydrated.svelte.ts';

	/**
	 * The app's one destructive action: a red row (last in its `Group`) that opens a confirm dialog;
	 * its solid red button posts `action`. Without JS the row is a details/summary confirm step.
	 */
	let {
		title,
		icon = 'trash',
		confirmTitle,
		confirmLabel = title,
		action,
		closeOnFailure = false,
		ondone,
		children
	}: {
		title: string;
		icon?: IconName;
		confirmTitle: string;
		confirmLabel?: string;
		action: string;
		closeOnFailure?: boolean;
		ondone?: (type: string, result: ActionResult) => unknown;
		/** The dialog's body (what is lost). */
		children?: Snippet;
	} = $props();

	const mounted = hydrated();
	let open = $state(false);
</script>

{#if mounted.current}
	<Row danger glyph={{ icon }} {title} onclick={() => (open = true)} />
{/if}
<li class:fallback={!mounted.current} hidden={mounted.current}>
	<ConfirmDialog
		bind:open
		triggerLabel={mounted.current ? undefined : title}
		title={confirmTitle}
		{confirmLabel}
		{action}
		{closeOnFailure}
		{ondone}
	>
		{@render children?.()}
	</ConfirmDialog>
</li>

<style>
	.fallback {
		padding: var(--spacing-row-y) var(--spacing-row-x);
		color: var(--color-destructive);
		list-style: none;
	}
</style>
