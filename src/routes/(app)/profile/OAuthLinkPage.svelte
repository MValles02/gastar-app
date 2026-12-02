<script lang="ts">
	import type { Snippet } from 'svelte';
	import { resolve } from '$app/paths';
	import ConfirmDialog from '#lib/components/ConfirmDialog.svelte';
	import Header from '#lib/components/base/Header.svelte';
	import Button from '#lib/components/base/Button.svelte';
	import SourceLogo from '#lib/components/links/SourceLogo.svelte';
	import SourceStatus from '#lib/components/links/SourceStatus.svelte';
	import { es } from '#lib/copy/es.ts';

	// The page of one OAuth link (Gmail, Mercado Pago): notices, the unlinked / linked / reconnect states
	// and Desvincular. The provider's own copy comes in as props and snippets.
	let {
		source,
		name,
		data,
		tagline,
		detail,
		connectNote,
		disconnectNote,
		linked,
		children
	}: {
		source: 'mp' | 'gmail';
		/** The provider as the copy names it: "Gmail", "Mercado Pago". */
		name: string;
		data: { flash: string | null; connection: { needsReconnect: boolean } | null };
		/** One line under the name while nothing is connected. */
		tagline: string;
		/** Under the name once connected (the Gmail address). */
		detail?: string;
		/** A muted line under Vincular. */
		connectNote?: string;
		disconnectNote: string;
		/** The linked state's settings; not shown while the link needs reconnecting. */
		linked?: Snippet;
		/** Below, whenever connected. */
		children?: Snippet;
	} = $props();

	const needsReconnect = $derived(!!data.connection?.needsReconnect);
</script>

<svelte:head>
	<title>{es.ui.docTitle(name)}</title>
</svelte:head>

<Header
	title={name}
	back={{ href: resolve('profile/vinculaciones'), label: es.profile.links.backToLinks }}
/>

<div class="page">
	{#if data.flash}<p class="flash" role="alert">{data.flash}</p>{/if}

	<div class="intro">
		<SourceLogo {source} size="hero" />
		<p class="name" aria-hidden="true">{name}</p>
		{#if !data.connection}
			<p class="muted">{tagline}</p>
		{:else}
			{#if detail}<p class="muted detail">{detail}</p>{/if}
			<SourceStatus state={needsReconnect ? 'reconnect' : 'linked'} />
		{/if}
	</div>

	{#if data.connection}
		{#if !needsReconnect}{@render linked?.()}{/if}
		{@render children?.()}
	{/if}

	<div class="actions">
		{#if !data.connection || needsReconnect}
			<form method="POST" action="?/connect">
				<Button type="submit" class="w-full">
					{needsReconnect ? es.profile.linkAction.reconnect : es.profile.linkAction.connect}
				</Button>
			</form>
			{#if !data.connection && connectNote}<p class="muted note">{connectNote}</p>{/if}
		{/if}
		{#if data.connection}
			<ConfirmDialog
				triggerLabel={es.profile.linkAction.disconnect}
				triggerVariant="destructive"
				triggerClass="w-full"
				title={es.profile.linkAction.disconnectTitle(name)}
				confirmLabel={es.profile.linkAction.disconnect}
				action="?/disconnect"
			>
				{disconnectNote}
			</ConfirmDialog>
		{/if}
	</div>
</div>

<style>
	.page {
		display: flex;
		flex-direction: column;
		gap: var(--space-5);
		padding-top: var(--space-1);
	}

	.flash {
		margin: 0;
		color: var(--negative);
	}

	.intro {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--space-2);
		text-align: center;
	}

	.name {
		margin: 0;
		font-size: var(--font-size-xl);
		font-weight: 600;
	}

	.muted {
		margin: 0;
		color: var(--text-muted);
	}

	.detail {
		overflow-wrap: anywhere;
	}

	.actions {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
	}

	.note {
		font-size: var(--font-size-sm);
		text-align: center;
	}
</style>
