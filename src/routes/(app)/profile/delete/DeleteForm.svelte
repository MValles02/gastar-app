<script lang="ts">
	import { PASSWORD_MAX_LENGTH } from '#lib/constants.ts';
	import { es } from '#lib/copy/es.ts';
	import FormShell from '#lib/components/forms/FormShell.svelte';
	import GoogleReauth, { needsGoogleReauth } from '#lib/components/GoogleReauth.svelte';
	import Field from '#lib/components/base/Field.svelte';
	import Group from '#lib/components/base/Group.svelte';
	import Glyph from '#lib/components/base/Glyph.svelte';
	import type { ReauthMode } from '#lib/server/reauth.ts';

	/** The "¿Darte de baja?" confirmation, inside the drawer over Perfil; posts `?/delete` to this route. */
	let {
		reauthMode = 'password',
		email = ''
	}: {
		/** 'password': confirms with it. Otherwise a Google-only user, who confirms by signing in with Google again ('recent': the session is recent enough to delete without it). */
		reauthMode?: ReauthMode;
		/** The account being deleted, shown to a user without a password. */
		email?: string;
	} = $props();

	let password = $state('');
	// The drawer's post reports the failure here.
	let posted = $state<{ formError?: string; reauth?: boolean } | undefined>();
	const message = $derived(posted?.formError);
	const hasPassword = $derived(reauthMode === 'password');
	const needsGoogle = $derived(needsGoogleReauth(reauthMode, !!posted?.reauth));
</script>

{#snippet intro()}
	<div class="intro">
		<Glyph icon="trash" tone="expense" size="hero" />
		<p class="title" aria-hidden="true">{es.profile.delete.title}</p>
		<p class="body">{es.profile.delete.body}</p>
		{#if !hasPassword}<p class="body">{es.profile.delete.account(email)}</p>{/if}
	</div>
{/snippet}

{#if needsGoogle}
	<GoogleReauth action="/profile/delete?/google" {message}>
		{@render intro()}
		<p>{es.profile.delete.google}</p>
	</GoogleReauth>
{:else}
	<FormShell
		action="/profile/delete?/delete"
		inPlace
		onsubmit={() => (posted = undefined)}
		onfailure={(data: { formError?: string; reauth?: boolean }) => (posted = data)}
		errorToast={es.profile.delete.failed}
		submitLabel={es.profile.delete.action}
		canSave={!hasPassword || !!password}
		cancel={false}
		danger
	>
		{@render intro()}

		{#if hasPassword}
			<Group outlineErrors>
				<li class:bad={!!message}>
					<Field
						layout="row"
						id="delete-password"
						name="password"
						label={es.profile.delete.password}
						type="password"
						bind:value={password}
						autocomplete="current-password"
						maxlength={PASSWORD_MAX_LENGTH}
						error={message}
						errorId="delete-error"
					/>
				</li>
			</Group>
		{/if}
	</FormShell>
{/if}

<style>
	.intro {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--space-2);
		text-align: center;
	}

	.title {
		font-size: var(--font-size-xl);
		font-weight: 600;
	}

	.body {
		color: var(--text-muted);
		font-size: var(--font-size-sm);
	}
</style>
