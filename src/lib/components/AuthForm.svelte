<script lang="ts">
	import type { Snippet } from 'svelte';
	import { enhance } from '$app/forms';
	import Button from '#lib/components/base/Button.svelte';
	import { focusFirstError } from '#lib/components/forms/form-enhance.ts';
	import { appear } from '#lib/motion.ts';

	// Auth page form: progressive enhancement, busy state, and focus on the first invalid
	// field after a failed submit. Children are the fields; the submit button comes last.
	let {
		action,
		submitLabel,
		error,
		onupdated,
		children,
		after
	}: {
		action: string;
		submitLabel: string;
		/** One form-level error line, right above the submit button. */
		error?: string;
		/** Runs after each submit result is applied (e.g. to clear a password). */
		onupdated?: () => void;
		children: Snippet;
		/** Rendered under the submit button (secondary actions). */
		after?: Snippet;
	} = $props();

	let busy = $state(false);
	let formEl: HTMLFormElement | undefined = $state();
</script>

<form
	bind:this={formEl}
	method="POST"
	{action}
	novalidate
	class="form"
	class:busy
	aria-busy={busy}
	use:enhance={() => {
		busy = true;
		return async ({ update }) => {
			await update({ reset: false });
			busy = false;
			onupdated?.();
			if (formEl) await focusFirstError(formEl);
		};
	}}
>
	{@render children()}

	{#if error}
		<p class="form-error" role="alert" in:appear>{error}</p>
	{/if}
	<Button type="submit" class="w-full" disabled={busy}>{submitLabel}</Button>
	{@render after?.()}
</form>

<style>
	.form {
		display: flex;
		flex-direction: column;
		gap: var(--space-4);
		transition: opacity var(--dur-fast) var(--ease-out);
	}

	.form.busy {
		opacity: 0.55;
	}

	.form-error {
		margin: 0;
		font-size: var(--font-size-sm);
		color: var(--negative);
	}
</style>
