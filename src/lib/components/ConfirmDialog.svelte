<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ActionResult } from '$app/forms';
	import { enhance } from '$app/forms';
	import { hydrated } from '#lib/hydrated.svelte.ts';
	import { followRedirect } from '#lib/nav-stack.svelte.ts';
	import { es } from '#lib/copy/es.ts';
	import Button from '#lib/components/base/Button.svelte';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';

	let {
		triggerLabel,
		triggerVariant = 'outline',
		title,
		confirmLabel,
		confirmVariant = 'danger',
		action,
		formId,
		closeOnFailure = false,
		ondone,
		triggerClass,
		open = $bindable(false),
		children
	}: {
		/** No `triggerLabel`: no trigger is rendered, the caller opens the dialog with `bind:open`. */
		triggerLabel?: string;
		triggerVariant?: 'default' | 'outline';
		title: string;
		confirmLabel: string;
		confirmVariant?: 'default' | 'danger';
		action: string;
		/** `id` of the confirm form, so inputs elsewhere on the page can join it with `form=`. */
		formId?: string;
		/** Close the dialog on a failed action too, so the page behind shows its error. */
		closeOnFailure?: boolean;
		/** Gets the result instead of following its redirect (e.g. a drawer that closes itself). */
		ondone?: (type: string, result: ActionResult) => unknown;
		/** Extra classes for the trigger button (and the no-JS summary). */
		triggerClass?: string;
		open?: boolean;
		children?: Snippet;
	} = $props();

	const mounted = hydrated();
	// While the action runs its button is off, so a second tap can't post it again.
	let submitting = $state(false);
</script>

{#if mounted.current}
	<AlertDialog.Root bind:open>
		{#if triggerLabel}
			<AlertDialog.Trigger>
				{#snippet child({ props })}
					<Button {...props} variant={triggerVariant} class={triggerClass}>{triggerLabel}</Button>
				{/snippet}
			</AlertDialog.Trigger>
		{/if}
		<AlertDialog.Content>
			<AlertDialog.Header>
				<AlertDialog.Title>{title}</AlertDialog.Title>
				{#if children}
					<AlertDialog.Description>{@render children()}</AlertDialog.Description>
				{/if}
			</AlertDialog.Header>
			<form
				id={formId}
				method="POST"
				{action}
				use:enhance={() => {
					submitting = true;
					return async (input) => {
						const { type } = input.result;
						if (closeOnFailure || (type !== 'failure' && type !== 'error')) open = false;
						if (ondone) await ondone(type, input.result);
						else await followRedirect(input);
						submitting = false;
					};
				}}
			>
				<AlertDialog.Footer>
					<AlertDialog.Cancel type="button">{es.ui.cancel}</AlertDialog.Cancel>
					<AlertDialog.Action
						type="submit"
						variant={confirmVariant}
						disabled={submitting}
						aria-busy={submitting ? 'true' : undefined}
					>
						{confirmLabel}
					</AlertDialog.Action>
				</AlertDialog.Footer>
			</form>
		</AlertDialog.Content>
	</AlertDialog.Root>
{:else if triggerLabel}
	<!-- No-JS fallback: a plain details/summary confirm step that posts the same action. -->
	<details>
		<summary class={['cursor-pointer font-semibold', triggerClass]}>{triggerLabel}</summary>
		<p class="mt-3 font-semibold">{title}</p>
		{#if children}<div class="mt-3 text-muted-foreground">{@render children()}</div>{/if}
		<form id={formId} method="POST" {action} class="mt-6 flex flex-wrap justify-end gap-3">
			<Button type="submit" variant={confirmVariant}>
				{confirmLabel}
			</Button>
		</form>
	</details>
{/if}
