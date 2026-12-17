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

<div class="flex flex-col gap-4 pt-1">
	<div class="flex flex-col items-center gap-2 text-center">
		<SourceLogo source="galicia" size="hero" />
		<p class="font-size-page font-semibold" aria-hidden="true">{es.profile.sources.galicia}</p>
		<p class="text-muted-foreground">{es.profile.galicia.tagline}</p>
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
		class="flex flex-col gap-3"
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
		<!-- The native input covers the whole zone: tapping anywhere opens the file chooser. -->
		<label
			class={[
				'relative flex min-h-hero cursor-pointer flex-row items-center justify-center gap-3 rounded-card border border-dashed border-input px-4 py-3 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary',
				fileName ? 'text-foreground' : 'text-muted-foreground'
			]}
		>
			<Icon name="file-up" />
			<span class="min-w-0 truncate">{fileName || es.profile.galicia.choosePdf}</span>
			<input
				class="absolute inset-0 cursor-pointer opacity-0"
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
