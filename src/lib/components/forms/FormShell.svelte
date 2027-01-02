<script lang="ts" generics="Failure extends Record<string, unknown>">
	import { onMount, tick, type Snippet } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { enhance, type SubmitFunction } from '$app/forms';
	import { hydrated } from '#lib/hydrated.svelte.ts';
	import { cn } from '#lib/utils.js';
	import { followRedirect } from '#lib/nav-stack.svelte.ts';
	import { es } from '#lib/copy/es.ts';
	import Button from '#lib/components/base/Button.svelte';
	import { focusFirstError, formScreen } from './form-enhance.ts';

	/**
	 * The `<form>` every create/edit form renders: progressive enhancement, the submitting state and
	 * the action bar. `page`: follows the action's redirect, failures re-render from the server
	 * (`errors` refocuses the first invalid field). `drawer`: a redirect calls `onsaved` (follows it
	 * when unset), a failure hands its data to `onfailure` and refocuses, anything else toasts
	 * `errorToast`. The bar is the full-width submit, disabled once hydrated until `canSave`.
	 * In a drawer, closing it asks before losing changes (not on a `danger` form).
	 * `variant` and `onsaved` default to the enclosing FormScreen's; an explicit prop wins.
	 */
	let {
		action,
		id,
		variant,
		inPlace = false,
		errors,
		validate,
		onsubmit,
		onfailure,
		onsaved,
		errorToast = es.ui.saveFailed,
		submitLabel = es.ui.save,
		canSave = true,
		danger = false,
		scroll = false,
		bar = true,
		class: className,
		submitting = $bindable(false),
		children
	}: {
		action: string;
		/** The form's `id`, for a submit button outside it (`form=`). */
		id?: string;
		variant?: 'page' | 'drawer';
		/** Handle failures and errors here on the page too, like the drawer does. */
		inPlace?: boolean;
		/** Page: the server-rendered field errors. */
		errors?: object;
		/** Checked before posting: false cancels the submit and focuses the first invalid field. */
		validate?: () => boolean;
		onsubmit?: () => void;
		onfailure?: (data: Partial<Failure>) => void;
		/** Drawer: the action redirected to `location` (the save succeeded). */
		onsaved?: (location: string) => void;
		errorToast?: string;
		submitLabel?: string;
		/** The submit is enabled (once hydrated). */
		canSave?: boolean;
		/** Red submit. */
		danger?: boolean;
		/** Fields in a scroll area above a pinned drawer bar: always, or only in the drawer. */
		scroll?: boolean | 'drawer';
		/** false: no action bar; the fields bring their own submit. */
		bar?: boolean;
		/** Layout overrides (e.g. a tighter `gap-3`). */
		class?: string;
		submitting?: boolean;
		children: Snippet;
	} = $props();

	const screen = formScreen();
	const drawer = $derived((variant ?? screen.variant) === 'drawer');
	const saved = $derived(onsaved ?? screen.onsaved);
	const local = $derived(drawer || inPlace);
	const wrap = $derived(scroll === true || (scroll === 'drawer' && drawer));
	let form = $state<HTMLFormElement>();
	const mounted = hydrated();

	$effect(() => {
		if (errors && Object.values(errors).some(Boolean)) focusFirstError(form);
	});

	const values = () => JSON.stringify([...new FormData(form)]);
	onMount(() => {
		if (danger || !screen.guard) return;
		let initial: string | undefined;
		// After a tick: the fields have put their first values in their inputs by then.
		void tick().then(() => form && (initial = values()));
		return screen.guard.watch(() => !!form && initial !== undefined && values() !== initial);
	});

	const submit: SubmitFunction = ({ cancel }) => {
		if (validate && !validate()) {
			cancel();
			focusFirstError(form);
			return;
		}
		submitting = true;
		onsubmit?.();
		return async (input) => {
			const { result } = input;
			if (result.type === 'redirect' && saved) saved(result.location);
			else if (local && result.type === 'failure') {
				onfailure?.((result.data ?? {}) as Partial<Failure>);
				focusFirstError(form);
			} else if (local && result.type !== 'redirect') toast.error(errorToast);
			else await followRedirect(input);
			submitting = false;
		};
	};
</script>

<form
	bind:this={form}
	{id}
	method="POST"
	{action}
	class={cn(
		scroll !== false && drawer ? 'flex min-h-0 flex-1 flex-col' : 'flex flex-col gap-4 pt-1',
		// `submitting`: a hook for the screens that dim their own fields while saving.
		submitting && 'submitting',
		className
	)}
	novalidate
	use:enhance={submit}
>
	{#if wrap}
		<div
			class={[
				'flex min-h-0 flex-col gap-4 overflow-y-auto',
				drawer && 'px-4 pt-1 pb-4',
				submitting && 'opacity-55'
			]}
		>
			{@render children()}
		</div>
	{:else}
		{@render children()}
	{/if}

	{#if bar}
		<div class={['flex gap-3', scroll !== false && 'bg-popover px-4 pt-3 pb-safe-bottom-sm']}>
			<Button
				type="submit"
				variant={danger ? 'danger' : 'default'}
				class="min-w-0 flex-1 basis-0 {danger ? 'whitespace-normal' : ''}"
				disabled={mounted.current && (!canSave || submitting)}
				aria-busy={submitting ? 'true' : undefined}
			>
				{submitLabel}
			</Button>
		</div>
	{/if}
</form>
