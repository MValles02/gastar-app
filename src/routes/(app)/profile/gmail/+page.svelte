<script lang="ts">
	import Group from '#lib/components/base/Group.svelte';
	import Row from '#lib/components/base/Row.svelte';
	import { resolve } from '$app/paths';
	import { cardNetworkName } from '#lib/imports.ts';
	import { es } from '#lib/copy/es.ts';
	import OAuthLinkPage from '../OAuthLinkPage.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<OAuthLinkPage
	source="gmail"
	name={es.profile.sources.gmail}
	{data}
	tagline={es.profile.gmail.tagline}
	detail={data.connection?.email}
	connectNote={es.profile.gmail.unverified}
	disconnectNote={es.profile.gmail.disconnectNote}
>
	{#if data.cards.length > 0}
		<Group>
			{#each data.cards as c (c.network + c.last4)}
				<Row
					href={resolve(`profile/gmail/cards/${c.slug}`)}
					glyph={{ icon: 'card', tone: 'neutral' }}
					title={es.imports.inbox.cardTitle(cardNetworkName(c.network), c.last4)}
					trailing={kind}
					chevron
				/>
				{#snippet kind()}<span class="kind"
						>{c.type === 'debit'
							? es.profile.gmail.cardKind.debit
							: es.profile.gmail.cardKind.credit}</span
					>{/snippet}
			{/each}
		</Group>
	{/if}
</OAuthLinkPage>

<style>
	.kind {
		color: var(--text-muted);
	}
</style>
