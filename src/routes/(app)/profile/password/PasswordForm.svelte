<script lang="ts">
	import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '#lib/constants.ts';
	import { es } from '#lib/copy/es.ts';
	import FormShell from '#lib/components/forms/FormShell.svelte';
	import GoogleReauth, { needsGoogleReauth } from '#lib/components/GoogleReauth.svelte';
	import Field from '#lib/components/base/Field.svelte';
	import Group from '#lib/components/base/Group.svelte';
	import type { ReauthMode } from '#lib/server/reauth.ts';

	type Errors = { current?: string; next?: string };

	/** The change-password form, inside the drawer: posts to /profile/password and reports the result instead of navigating. */
	let {
		reauthMode = 'password'
	}: {
		/** 'password': changes it. Otherwise a Google-only user, who creates a password (no current one to ask for; 'recent': the session is recent enough). */
		reauthMode?: ReauthMode;
	} = $props();

	let current = $state('');
	let next = $state('');
	// The drawer's post reports failures here; the drawer unmounts on close, so they never outlive it.
	let posted = $state<{ errors: Errors; formError?: string; reauth?: boolean }>({ errors: {} });
	const hasPassword = $derived(reauthMode === 'password');
	const needsGoogle = $derived(needsGoogleReauth(reauthMode, !!posted.reauth));
</script>

{#if needsGoogle}
	<div class="reauth">
		<GoogleReauth action="/profile/password?/google" message={posted.formError}>
			<p>{es.profile.password.googleConfirm}</p>
		</GoogleReauth>
	</div>
{:else}
	<FormShell
		action="/profile/password?/save"
		onfailure={(data: { errors?: Errors; formError?: string; reauth?: boolean }) =>
			(posted = { errors: data.errors ?? {}, formError: data.formError, reauth: data.reauth })}
		canSave={(!hasPassword || !!current) && !!next}
		cancel={false}
		style="--form-gap: var(--space-3)"
	>
		<Group outlineErrors>
			{#if hasPassword}
				<li class:bad={posted.errors.current}>
					<Field
						layout="row"
						id="current-password"
						name="currentPassword"
						label={es.profile.password.current}
						type="password"
						bind:value={current}
						autocomplete="current-password"
						maxlength={PASSWORD_MAX_LENGTH}
						error={posted.errors.current}
						errorId="current-error"
					/>
				</li>
			{/if}
			<li class:bad={posted.errors.next}>
				<Field
					layout="row"
					id="new-password"
					name="newPassword"
					label={es.profile.password.next}
					type="password"
					bind:value={next}
					autocomplete="new-password"
					minlength={PASSWORD_MIN_LENGTH}
					maxlength={PASSWORD_MAX_LENGTH}
					error={posted.errors.next}
					errorId="next-error"
				/>
			</li>
		</Group>
		<p class="hint">{es.common.fields.passwordMin}</p>
		{#if posted.formError}<p class="error" role="alert">{posted.formError}</p>{/if}
	</FormShell>
{/if}

<style>
	.reauth {
		display: flex;
		flex-direction: column;
		gap: var(--space-4);
		padding: var(--space-1) var(--space-4) var(--space-4);
	}

	.hint {
		color: var(--text-muted);
		font-size: var(--font-size-sm);
	}

	.error {
		color: var(--negative);
		font-size: var(--font-size-sm);
	}
</style>
