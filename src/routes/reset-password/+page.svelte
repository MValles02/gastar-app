<script lang="ts">
	import { PASSWORD_MIN_LENGTH } from '#lib/constants.ts';
	import { es } from '#lib/copy/es.ts';
	import { resolve } from '$app/paths';
	import AuthForm from '#lib/components/AuthForm.svelte';
	import AuthPage from '#lib/components/AuthPage.svelte';
	import Button from '#lib/components/base/Button.svelte';
	import Field from '#lib/components/base/Field.svelte';
	import Group from '#lib/components/base/Group.svelte';
	import LinkExpired from '#lib/components/LinkExpired.svelte';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	let password = $state('');

	const expired = $derived(data.expired || !!form?.errors?.token);
</script>

<svelte:head>
	<title>{expired ? es.auth.titles.expired : es.auth.titles.reset}</title>
</svelte:head>

{#if expired}
	<LinkExpired description={es.auth.expired.reset}>
		<Button href={resolve('forgot-password')} class="w-full">{es.auth.expired.again}</Button>
	</LinkExpired>
{:else}
	<AuthPage back={resolve('login')} icon="lock" title={es.auth.reset.title}>
		<AuthForm action="?/reset" submitLabel={es.auth.reset.submit} onupdated={() => (password = '')}>
			<input type="hidden" name="token" value={data.token} />
			<Group outlineErrors>
				<li data-invalid={!!form?.errors?.password || undefined}>
					<Field
						id="password"
						name="password"
						label={es.auth.fields.password}
						type="password"
						required
						bind:value={password}
						autocomplete="new-password"
						minlength={PASSWORD_MIN_LENGTH}
						error={form?.errors?.password}
						hint={es.common.fields.passwordMin}
					/>
				</li>
			</Group>
		</AuthForm>
	</AuthPage>
{/if}
