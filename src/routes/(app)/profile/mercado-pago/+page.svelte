<script lang="ts">
	import Group from '#lib/components/base/Group.svelte';
	import Button from '#lib/components/base/Button.svelte';
	import { resolve } from '$app/paths';
	import { openShallow } from '#lib/open-shallow.ts';
	import { autosave, submitAction } from '#lib/autosave.ts';
	import OptionPicker from '#lib/components/pickers/OptionPicker.svelte';
	import { es } from '#lib/copy/es.ts';
	import { CURRENCY_NAME } from '#lib/money.ts';
	import { refreshAll } from '$app/navigation';
	import { toast } from 'svelte-sonner';
	import OAuthLinkPage from '../OAuthLinkPage.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	// A save sets the value at once; a reload (Deshacer) brings the stored one back in.
	let accountId = $derived(data.connection?.accountId ?? '');
	let errors = $state<{ accountId?: string }>({});

	async function saveAccount(next: string) {
		if (!next || next === accountId) return;
		errors.accountId = undefined;
		// The first pick has nothing to go back to: no Deshacer.
		if (!accountId) {
			const r = await submitAction('?/account', { accountId: next });
			if (r.type === 'success') {
				accountId = next;
				toast.success(es.profile.accountSaved);
				await refreshAll();
			} else errors.accountId = es.imports.accountIn(CURRENCY_NAME.ARS);
			return;
		}
		errors.accountId =
			(await autosave<{ accountId: string }>({
				path: '?/account',
				fields: { accountId: next },
				previous: { accountId },
				apply: (res) => (accountId = res.accountId)
			})) ?? undefined;
	}
</script>

<OAuthLinkPage
	source="mp"
	name={es.profile.sources.mp}
	{data}
	tagline={es.profile.mercadoPago.tagline}
	disconnectNote={es.profile.mercadoPago.disconnectNote}
>
	{#snippet linked()}
		<Group>
			<li role="listitem">
				<form method="POST" action="?/account">
					<OptionPicker
						name="accountId"
						icon="wallet"
						legend={es.profile.mercadoPago.accountLegend}
						title={es.profile.mercadoPago.accountTitle}
						items={data.accounts}
						bind:value={() => accountId, (v) => void saveAccount(v)}
						placeholder={es.profile.pick}
						error={errors.accountId}
						errorId="account-error"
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
		</Group>
	{/snippet}
</OAuthLinkPage>

<style>
	.hint {
		margin: 0;
		padding: var(--space-row-y) var(--space-row-x);
		color: var(--text-muted);
		font-size: var(--font-size-sm);
	}
</style>
