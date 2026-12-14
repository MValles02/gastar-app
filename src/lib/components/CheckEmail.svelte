<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import AuthPage from '#lib/components/AuthPage.svelte';
	import Button from '#lib/components/base/Button.svelte';
	import { RESEND_COOLDOWN_SECONDS } from '#lib/constants.ts';
	import { es } from '#lib/copy/es.ts';
	import { appear } from '#lib/motion.ts';

	// Shared "Revisá tu email" screen. The page that renders it must have a `resend` action.
	// `verify` confirms an account; `reset` is the neutral password-reset confirmation and never says
	// whether the address has an account. `onshown` runs once the screen has mounted.
	let {
		email,
		kind,
		backHref,
		onshown
	}: { email: string; kind: 'verify' | 'reset'; backHref: string; onshown?: () => void } = $props();

	// Starts at 0 so without JS the button stays usable; the countdown only exists with JS.
	let seconds = $state(0);
	let sent = $state(false);

	onMount(() => {
		onshown?.();
		seconds = RESEND_COOLDOWN_SECONDS;
		const timer = setInterval(() => {
			if (seconds > 0) seconds--;
		}, 1000);
		return () => clearInterval(timer);
	});

	const copy = $derived(es.auth.checkEmail[kind]);
	const clock = $derived(`${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`);
</script>

<AuthPage back={backHref} title={es.auth.checkEmail.title} icon="mail">
	{#snippet description()}
		{copy.before}<b>{email}</b>{copy.after}
	{/snippet}

	<form
		method="POST"
		action="?/resend"
		class="actions"
		use:enhance={({ cancel }) => {
			if (seconds > 0) {
				cancel();
				return;
			}
			return async ({ update }) => {
				await update({ reset: false });
				seconds = RESEND_COOLDOWN_SECONDS;
				sent = true;
			};
		}}
	>
		<input type="hidden" name="email" value={email} />
		<Button href={resolve('login')} class="w-full">{es.auth.checkEmail.toLogin}</Button>
		<Button
			type="submit"
			variant="outline"
			class="w-full aria-disabled:opacity-50"
			aria-disabled={seconds > 0}
		>
			{seconds > 0 ? es.auth.checkEmail.resendIn(clock) : es.auth.checkEmail.resend}
		</Button>
		{#if sent}
			<p class="sent" role="status" in:appear>{es.auth.checkEmail.resent}</p>
		{/if}
	</form>
</AuthPage>

<style>
	.actions {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
	}

	.sent {
		margin: 0;
		font-size: var(--text-sm);
		color: var(--color-muted-foreground);
	}
</style>
