<script lang="ts">
	import type { Snippet } from 'svelte';
	import { resolve } from '$app/paths';
	import DangerRow from '#lib/components/DangerRow.svelte';
	import FieldError from '#lib/components/base/FieldError.svelte';
	import Group from '#lib/components/base/Group.svelte';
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

<Header title={name} back={resolve('profile/vinculaciones')} />

<div class="flex flex-col gap-6 pt-1">
	<FieldError message={data.flash} />

	<div class="flex flex-col items-center gap-2 text-center">
		<SourceLogo {source} size="hero" />
		<p class="font-size-page font-semibold" aria-hidden="true">{name}</p>
		{#if !data.connection}
			<p class="text-muted-foreground">{tagline}</p>
		{:else}
			{#if detail}<p class="text-muted-foreground wrap-anywhere">{detail}</p>{/if}
			<SourceStatus state={needsReconnect ? 'reconnect' : 'linked'} />
		{/if}
	</div>

	{#if data.connection}
		{#if !needsReconnect}{@render linked?.()}{/if}
		{@render children?.()}
	{/if}

	<div class="flex flex-col gap-3">
		{#if !data.connection || needsReconnect}
			<form method="POST" action="?/connect">
				<Button type="submit" class="w-full">
					{needsReconnect ? es.profile.linkAction.reconnect : es.profile.linkAction.connect}
				</Button>
			</form>
		{/if}
		{#if data.connection}
			<Group>
				<DangerRow
					icon="unlink"
					title={es.profile.linkAction.disconnect}
					confirmTitle={es.profile.linkAction.disconnectTitle(name)}
					action="?/disconnect"
				>
					{disconnectNote}
				</DangerRow>
			</Group>
		{/if}
	</div>
</div>
