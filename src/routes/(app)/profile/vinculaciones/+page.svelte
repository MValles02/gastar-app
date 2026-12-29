<script lang="ts">
	import Group from '#lib/components/base/Group.svelte';
	import Row from '#lib/components/base/Row.svelte';
	import { resolve } from '$app/paths';
	import Header from '#lib/components/base/Header.svelte';
	import FormShell from '#lib/components/forms/FormShell.svelte';
	import { savedInPlace } from '#lib/components/forms/form-enhance.ts';
	import SourceLogo from '#lib/components/links/SourceLogo.svelte';
	import SourceStatus from '#lib/components/links/SourceStatus.svelte';
	import DatePicker from '#lib/components/pickers/DatePicker.svelte';
	import { es } from '#lib/copy/es.ts';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	// svelte-ignore state_referenced_locally
	let importFrom = $state(data.importFrom ?? '');
	const error = $derived(form?.errors?.from);

	const linkState = (state: string | null | undefined) =>
		state === 'linked' ? 'linked' : state === 'reconnect' ? 'reconnect' : 'unlinked';
</script>

<svelte:head>
	<title>{es.ui.docTitle(es.profile.links.title)}</title>
</svelte:head>

<Header title={es.profile.links.title} back={resolve('profile')} />

<div class="flex flex-col gap-3">
	{#if data.pending !== null}
		{#snippet count()}<span class="text-muted-foreground tabular-nums">
				{data.pending}
			</span>{/snippet}
		<Group>
			<Row
				href={resolve('imports')}
				glyph={{ icon: 'movements', tone: data.pending ? 'warning' : 'neutral' }}
				title={es.imports.inbox.title}
				trailing={count}
			/>
		</Group>
	{/if}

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
			/>
		{/if}
		{#if data.gmail !== undefined}
			<Row
				href={resolve('profile/gmail')}
				lead={gmailLogo}
				title={es.profile.sources.gmail}
				trailing={gmailStatus}
			/>
		{/if}
		<Row
			href={resolve('profile/galicia')}
			lead={galiciaLogo}
			title={es.profile.sources.galicia}
			trailing={galiciaStatus}
		/>
	</Group>

	{#if data.importFrom}
		<FormShell
			action="?/importFrom"
			errors={{ from: error }}
			canSave={!data.running && importFrom !== data.importFrom}
			onsaved={savedInPlace}
		>
			<Group outlineErrors>
				<li data-invalid={!!error || undefined}>
					<fieldset class="m-0 min-w-0 border-0 p-0" disabled={data.running}>
						<DatePicker
							name="from"
							label={es.profile.links.importFrom}
							bind:value={importFrom}
							min={data.earliest}
							max={data.today}
							{error}
							errorId="from-error"
						/>
					</fieldset>
				</li>
			</Group>
		</FormShell>
		{#if data.running}
			<p class="px-4 font-size-sm text-muted-foreground">{es.profile.links.running}</p>
		{/if}
	{/if}
</div>
