<script lang="ts">
	import Group from '#lib/components/base/Group.svelte';
	import Row from '#lib/components/base/Row.svelte';
	import { resolve } from '$app/paths';
	import Header from '#lib/components/base/Header.svelte';
	import Button from '#lib/components/base/Button.svelte';
	import SourceLogo from '#lib/components/links/SourceLogo.svelte';
	import SourceStatus from '#lib/components/links/SourceStatus.svelte';
	import DatePicker from '#lib/components/pickers/DatePicker.svelte';
	import { es } from '#lib/copy/es.ts';
	import { autosave } from '#lib/autosave.ts';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	// A save sets the value at once; a reload (Deshacer) brings the stored one back in.
	let importFrom = $derived(data.importFrom ?? '');
	let errors = $state<{ from?: string }>({});

	const linkState = (state: string | null | undefined) =>
		state === 'linked' ? 'linked' : state === 'reconnect' ? 'reconnect' : 'unlinked';

	async function saveFrom(next: string) {
		if (!next || next === importFrom) return;
		errors.from =
			(await autosave<{ from: string }>({
				path: '?/importFrom',
				fields: { from: next },
				previous: { from: importFrom },
				apply: (res) => (importFrom = res.from)
			})) ?? undefined;
	}
</script>

<svelte:head>
	<title>{es.ui.docTitle(es.profile.links.title)}</title>
</svelte:head>

<Header
	title={es.profile.links.title}
	back={{ href: resolve('profile'), label: es.profile.links.back }}
/>

<div class="page">
	{#snippet mpLogo()}<SourceLogo source="mp" />{/snippet}
	{#snippet gmailLogo()}<SourceLogo source="gmail" />{/snippet}
	{#snippet galiciaLogo()}<SourceLogo source="galicia" />{/snippet}
	{#snippet mpStatus()}<SourceStatus state={linkState(data.mp)} />{/snippet}
	{#snippet gmailStatus()}<SourceStatus state={linkState(data.gmail)} />{/snippet}
	{#snippet galiciaStatus()}<SourceStatus state={data.galiciaReady ? 'ready' : 'setup'} />{/snippet}

	<Group>
		{#if data.mp}
			<Row
				href={resolve('profile/mercado-pago')}
				lead={mpLogo}
				title={es.profile.sources.mp}
				trailing={mpStatus}
				chevron
			/>
		{/if}
		{#if data.gmail !== undefined}
			<Row
				href={resolve('profile/gmail')}
				lead={gmailLogo}
				title={es.profile.sources.gmail}
				trailing={gmailStatus}
				chevron
			/>
		{/if}
		<Row
			href={resolve('profile/galicia')}
			lead={galiciaLogo}
			title={es.profile.sources.galicia}
			trailing={galiciaStatus}
			chevron
		/>
	</Group>

	{#if data.importFrom}
		<Group>
			<li role="listitem">
				<form method="POST" action="?/importFrom" novalidate>
					<fieldset disabled={data.running}>
						<DatePicker
							name="from"
							label={es.profile.links.importFrom}
							bind:value={() => importFrom, (v) => void saveFrom(v)}
							min={data.earliest}
							max={data.today}
							error={errors.from}
							errorId="from-error"
						/>
					</fieldset>
					<noscript
						><Button type="submit" variant="outline">{es.profile.links.saveDate}</Button></noscript
					>
				</form>
			</li>
		</Group>
		{#if data.running}
			<p class="note">{es.profile.links.running}</p>
		{/if}
	{/if}
</div>

<style>
	.page {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
	}

	fieldset {
		min-width: 0;
		margin: 0;
		padding: 0;
		border: 0;
	}

	.note {
		padding-inline: var(--space-4);
		color: var(--text-muted);
		font-size: var(--font-size-sm);
	}
</style>
