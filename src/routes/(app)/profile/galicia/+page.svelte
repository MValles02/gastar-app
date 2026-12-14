<script lang="ts">
	import Group from '#lib/components/base/Group.svelte';
	import { resolve } from '$app/paths';
	import { enhance } from '$app/forms';
	import Icon from '#lib/components/Icon.svelte';
	import FieldError from '#lib/components/base/FieldError.svelte';
	import FormShell from '#lib/components/forms/FormShell.svelte';
	import { savedInPlace } from '#lib/components/forms/form-enhance.ts';
	import AccountLinkPicker from '#lib/components/links/AccountLinkPicker.svelte';
	import SourceLogo from '#lib/components/links/SourceLogo.svelte';
	import Header from '#lib/components/base/Header.svelte';
	import Button from '#lib/components/base/Button.svelte';
	import { es } from '#lib/copy/es.ts';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	// svelte-ignore state_referenced_locally
	let ars = $state(data.arsAccountId ?? '');
	// svelte-ignore state_referenced_locally
	let usd = $state(data.usdAccountId ?? '');
	const errors = $derived(form && 'errors' in form ? form.errors : {});
	let uploading = $state(false);
	let fileName = $state('');
</script>

<svelte:head>
	<title>{es.ui.docTitle(es.profile.sources.galicia)}</title>
</svelte:head>

<Header title={es.profile.sources.galicia} back={resolve('profile/vinculaciones')} />

<div class="page">
	<div class="intro">
		<SourceLogo source="galicia" size="hero" />
		<p class="name" aria-hidden="true">{es.profile.sources.galicia}</p>
		<p class="muted">{es.profile.galicia.tagline}</p>
	</div>

	<FormShell
		action="?/account"
		{errors}
		canSave={ars !== (data.arsAccountId ?? '') || usd !== (data.usdAccountId ?? '')}
		onsaved={savedInPlace}
	>
		<Group outlineErrors>
			<AccountLinkPicker
				name="arsAccountId"
				currency="ARS"
				title={es.profile.galicia.arsTitle}
				items={data.arsAccounts}
				bind:value={ars}
				error={errors?.arsAccountId}
			/>
			<AccountLinkPicker
				name="usdAccountId"
				currency="USD"
				title={es.profile.galicia.usdTitle}
				items={data.usdAccounts}
				bind:value={usd}
				error={errors?.usdAccountId}
			/>
		</Group>
	</FormShell>

	<form
		class="upload"
		method="POST"
		action="?/upload"
		enctype="multipart/form-data"
		use:enhance={() => {
			uploading = true;
			return async ({ update }) => {
				await update({ reset: false });
				uploading = false;
			};
		}}
	>
		<label class="file" class:chosen={!!fileName}>
			<Icon name="file-up" />
			<span class="file-name">{fileName || es.profile.galicia.choosePdf}</span>
			<input
				type="file"
				name="statement"
				accept="application/pdf,.pdf"
				required
				aria-describedby={form?.errors?.upload ? 'upload-error' : undefined}
				onchange={(e) => (fileName = e.currentTarget.files?.[0]?.name ?? '')}
			/>
		</label>
		<FieldError id="upload-error" message={form?.errors?.upload} />
		<Button type="submit" class="w-full" disabled={!data.arsAccountId || uploading}>
			{uploading ? es.profile.galicia.uploading : es.profile.galicia.upload}
		</Button>
	</form>
</div>

<style>
	.page {
		display: flex;
		flex-direction: column;
		gap: var(--space-4);
		padding-top: var(--space-1);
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
		font-size: var(--text-page);
		font-weight: 600;
	}

	.muted {
		margin: 0;
		color: var(--color-muted-foreground);
	}

	.upload {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
	}

	/* The native input covers the whole zone: tapping anywhere opens the file chooser. */
	.file {
		position: relative;
		display: flex;
		flex-direction: row;
		align-items: center;
		justify-content: center;
		gap: var(--space-3);
		min-height: var(--spacing-hero);
		padding: var(--space-3) var(--space-4);
		border: 1px dashed var(--color-input);
		border-radius: var(--radius-card);
		color: var(--color-muted-foreground);
		cursor: pointer;
	}

	.file.chosen {
		color: var(--color-foreground);
	}

	.file-name {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.file input {
		position: absolute;
		inset: 0;
		opacity: 0;
		cursor: pointer;
	}

	.file:focus-within {
		outline: 2px solid var(--color-primary);
		outline-offset: 2px;
	}
</style>
