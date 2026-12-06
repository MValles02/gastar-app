<script lang="ts">
	import Group from '#lib/components/base/Group.svelte';
	import { resolve } from '$app/paths';
	import { openShallow } from '#lib/open-shallow.ts';
	import { enhance } from '$app/forms';
	import { refreshAll } from '$app/navigation';
	import { toast } from 'svelte-sonner';
	import { autosave, submitAction } from '#lib/autosave.ts';
	import Icon from '#lib/components/Icon.svelte';
	import SourceLogo from '#lib/components/links/SourceLogo.svelte';
	import OptionPicker from '#lib/components/pickers/OptionPicker.svelte';
	import Header from '#lib/components/base/Header.svelte';
	import Button from '#lib/components/base/Button.svelte';
	import { es } from '#lib/copy/es.ts';
	import { CURRENCY_NAME, type Currency } from '#lib/money.ts';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	// A save sets the value at once; a reload (Deshacer) brings the stored one back in.
	let ids = $derived({ ARS: data.arsAccountId ?? '', USD: data.usdAccountId ?? '' });
	let errors = $state<Partial<Record<Currency, string>>>({});
	let uploading = $state(false);
	let fileName = $state('');

	const ERROR = {
		ARS: es.imports.accountIn(CURRENCY_NAME.ARS),
		USD: es.imports.accountIn(CURRENCY_NAME.USD)
	};

	async function save(currency: Currency, next: string) {
		const previous = ids[currency];
		if (!next || next === previous) return;
		errors[currency] = undefined;
		const apply = (res: { accountId: string }) => (ids = { ...ids, [currency]: res.accountId });
		// The first pick has nothing to go back to: no Deshacer.
		if (!previous) {
			const r = await submitAction('?/account', { currency, accountId: next });
			if (r.type === 'success') {
				apply({ accountId: next });
				toast.success(es.profile.accountSaved);
				await refreshAll();
			} else errors[currency] = ERROR[currency];
			return;
		}
		errors[currency] =
			(await autosave<{ accountId: string }>({
				path: '?/account',
				fields: { currency, accountId: next },
				previous: { currency, accountId: previous },
				apply
			})) ?? undefined;
	}
</script>

<svelte:head>
	<title>{es.ui.docTitle(es.profile.sources.galicia)}</title>
</svelte:head>

<Header
	title={es.profile.sources.galicia}
	back={{ href: resolve('profile/vinculaciones'), label: es.profile.links.backToLinks }}
/>

<div class="page">
	<div class="intro">
		<SourceLogo source="galicia" size="hero" />
		<p class="name" aria-hidden="true">{es.profile.sources.galicia}</p>
		<p class="muted">{es.profile.galicia.tagline}</p>
	</div>

	<Group>
		<li role="listitem">
			<form method="POST" action="?/account">
				<input type="hidden" name="currency" value="ARS" />
				<OptionPicker
					name="accountId"
					icon="cash"
					legend={es.accounts.currency.ARS}
					title={es.profile.galicia.arsTitle}
					items={data.arsAccounts}
					bind:value={() => ids.ARS, (v) => void save('ARS', v)}
					placeholder={es.profile.pick}
					error={errors.ARS}
					errorId="ars-error"
				>
					{#snippet empty()}
						<p class="hint">
							{es.profile.needArs}
							<a
								href={resolve('accounts/new')}
								onclick={(e) => openShallow(e, resolve('accounts/new'), 'newAccount')}
							>
								{es.accounts.create}
							</a>
						</p>
					{/snippet}
				</OptionPicker>
				<noscript><Button type="submit" variant="outline">{es.ui.save}</Button></noscript>
			</form>
		</li>
		<li role="listitem">
			<form method="POST" action="?/account">
				<input type="hidden" name="currency" value="USD" />
				<OptionPicker
					name="accountId"
					icon="dollar"
					legend={es.accounts.currency.USD}
					title={es.profile.galicia.usdTitle}
					items={data.usdAccounts}
					bind:value={() => ids.USD, (v) => void save('USD', v)}
					placeholder={es.profile.optional}
					error={errors.USD}
					errorId="usd-error"
				>
					{#snippet empty()}
						<p class="hint">
							{es.profile.noUsd}
							<a
								href={resolve('accounts/new')}
								onclick={(e) => openShallow(e, resolve('accounts/new'), 'newAccount')}
							>
								{es.accounts.create}
							</a>
						</p>
					{/snippet}
				</OptionPicker>
				<noscript><Button type="submit" variant="outline">{es.ui.save}</Button></noscript>
			</form>
		</li>
	</Group>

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
				aria-describedby={form?.upload ? 'upload-error' : undefined}
				onchange={(e) => (fileName = e.currentTarget.files?.[0]?.name ?? '')}
			/>
		</label>
		{#if form?.upload}<p id="upload-error" class="error" role="alert">{form.upload}</p>{/if}
		<Button type="submit" class="w-full" disabled={!ids.ARS || uploading}>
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
		font-size: var(--font-size-xl);
		font-weight: 600;
	}

	.muted,
	.hint,
	.error {
		margin: 0;
	}

	.muted {
		color: var(--text-muted);
	}

	.hint {
		padding: var(--space-row-y) var(--space-row-x);
		color: var(--text-muted);
		font-size: var(--font-size-sm);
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
		min-height: var(--size-hero);
		padding: var(--space-3) var(--space-4);
		border: 1px dashed var(--border-strong);
		border-radius: var(--radius-card);
		color: var(--text-muted);
		cursor: pointer;
	}

	.file.chosen {
		color: var(--text);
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
		outline: 2px solid var(--primary);
		outline-offset: 2px;
	}

	.error {
		padding-inline: var(--space-4);
		color: var(--negative);
		font-size: var(--font-size-sm);
	}
</style>
