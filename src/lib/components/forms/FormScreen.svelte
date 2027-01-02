<script lang="ts">
	import type { ComponentProps, Snippet } from 'svelte';
	import Sheet from '#lib/components/base/Sheet.svelte';
	import DiscardDialog from './DiscardDialog.svelte';
	import { DiscardGuard } from './discard.svelte.ts';
	import { setFormScreen } from './form-enhance.ts';

	/**
	 * A form route's one screen: the bottom drawer over the screen it was opened from, or, with
	 * `bind:open` too, a sub-task drawer stacked over the form it feeds (it stacks by itself: Sheet
	 * nests inside another drawer). Shares `variant`, `onclose` and `onsaved` with the form inside it
	 * (FormShell reads them as defaults). Closing it with unsaved changes asks first.
	 */
	let {
		title,
		onclose,
		onsaved,
		open = $bindable(true),
		drawerProps,
		children
	}: {
		title: string;
		/** Closes the drawer (the (app) layout passes it). */
		onclose: () => void;
		/** The action redirected to `location`. */
		onsaved?: (location: string) => unknown;
		/** Bound by a sub-task drawer the parent opens and closes itself (`onclose` sets it false). */
		open?: boolean;
		/** Sheet options where they differ from the page (another `title`, `bare`). */
		drawerProps?: Partial<Omit<ComponentProps<typeof Sheet>, 'children' | 'open' | 'onclose'>>;
		children: Snippet;
	} = $props();

	const guard = new DiscardGuard();
	$effect(() => guard.mount());

	function close() {
		open = false;
		onclose();
	}

	setFormScreen({
		variant: 'drawer',
		guard,
		get onclose() {
			return onclose;
		},
		get onsaved() {
			return onsaved;
		}
	});
</script>

<Sheet
	{title}
	{...drawerProps}
	bind:open
	{onclose}
	blocked={guard.dirty}
	onblocked={() => guard.leave(close)}
>
	{@render children()}
</Sheet>
<DiscardDialog {guard} />
