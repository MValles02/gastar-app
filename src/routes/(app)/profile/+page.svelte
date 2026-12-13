<script lang="ts">
	import Group from '#lib/components/base/Group.svelte';
	import Row from '#lib/components/base/Row.svelte';
	import SectionLabel from '#lib/components/base/SectionLabel.svelte';
	import { resolve } from '$app/paths';
	import { enhance } from '$app/forms';
	import { openShallow } from '#lib/open-shallow.ts';
	import Field from '#lib/components/base/Field.svelte';
	import FieldError from '#lib/components/base/FieldError.svelte';
	import Header from '#lib/components/base/Header.svelte';
	import Segmented from '#lib/components/base/Segmented.svelte';
	import FormScreen from '#lib/components/forms/FormScreen.svelte';
	import FormShell from '#lib/components/forms/FormShell.svelte';
	import { closeAfterSave } from '#lib/components/forms/form-enhance.ts';
	import Button from '#lib/components/base/Button.svelte';
	import { es } from '#lib/copy/es.ts';
	import { USER_NAME_MAX_LENGTH } from '#lib/constants.ts';
	import { applyTheme, THEMES } from '#lib/theme.ts';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	const name = $derived(data.user.name);
	const initials = $derived(
		name
			.split(/\s+/)
			.filter(Boolean)
			.slice(0, 2)
			.map((w) => w[0].toUpperCase())
			.join('')
	);
	let selected = $derived(data.theme);
	let themeForm: HTMLFormElement;
	const themeOptions = THEMES.map((value) => ({ value, label: es.profile.theme[value] }));

	// The name's drawer: opened blank with the stored name; failures come back from its post.
	let nameOpen = $state(false);
	let draft = $state('');
	let nameError = $state<string | undefined>();
	function editName() {
		draft = name;
		nameError = undefined;
		nameOpen = true;
	}
</script>

<svelte:head>
	<title>{es.ui.docTitle(es.profile.title)}</title>
</svelte:head>

<Header title={es.profile.title} back={resolve('')} />

<div class="page">
	<div class="who">
		<span class="initials" aria-hidden="true">{initials}</span>
		<p class="who-text">
			<span class="name">{name}</span>
			<span class="email">{data.user.email}</span>
		</p>
	</div>

	{#snippet accountsCount()}<span class="val">{data.counts.accounts}</span>{/snippet}
	{#snippet categoriesCount()}<span class="val">{data.counts.categories}</span>{/snippet}
	{#snippet nameValue()}<span class="val">{name}</span>{/snippet}

	<section aria-labelledby="profile-data">
		<SectionLabel id="profile-data" text={es.profile.sections.data} />
		<Group>
			<Row
				href={resolve('accounts')}
				glyph={{ icon: 'accounts', tone: 'neutral' }}
				title={es.accounts.title}
				trailing={accountsCount}
			/>
			<Row
				href={resolve('categories')}
				glyph={{ icon: 'categories', tone: 'neutral' }}
				title={es.categories.title}
				trailing={categoriesCount}
			/>
			<Row
				href={resolve('profile/vinculaciones')}
				glyph={{ icon: 'link', tone: 'neutral' }}
				title={es.profile.links.title}
			/>
		</Group>
	</section>

	<section aria-labelledby="profile-account">
		<SectionLabel id="profile-account" text={es.profile.sections.account} />
		<Group>
			<Row
				glyph={{ icon: 'profile', tone: 'neutral' }}
				title={es.ui.name}
				trailing={nameValue}
				haspopup
				onclick={editName}
			/>
			<Row
				href={resolve('profile/password')}
				glyph={{ icon: 'lock', tone: 'neutral' }}
				title={data.hasPassword ? es.profile.password.row : es.profile.password.createRow}
				onclick={(e: MouseEvent) => openShallow(e, resolve('profile/password'), 'password')}
			/>
		</Group>
	</section>

	<section aria-labelledby="theme-heading">
		<SectionLabel id="theme-heading" text={es.profile.sections.appearance} />
		<Group>
			<li role="listitem">
				<form
					method="POST"
					action="?/theme"
					class="theme"
					bind:this={themeForm}
					use:enhance={() => {
						return async ({ result, update }) => {
							if (result.type === 'success') applyTheme(selected);
							await update({ reset: false });
						};
					}}
				>
					<Segmented
						name="theme"
						options={themeOptions}
						bind:value={selected}
						labelledby="theme-heading"
						onchange={() => themeForm.requestSubmit()}
					/>

					<FieldError message={form?.errors?.form} />

					<noscript><Button type="submit" variant="outline">{es.ui.save}</Button></noscript>
				</form>
			</li>
		</Group>
	</section>

	<Group>
		<li role="listitem">
			<form method="POST" action="/logout">
				<Row
					item={false}
					submit
					glyph={{ icon: 'logout', tone: 'neutral' }}
					title={es.profile.logout}
				/>
			</form>
		</li>
		<Row
			danger
			href={resolve('profile/delete')}
			glyph={{ icon: 'trash' }}
			title={es.profile.delete.action}
			onclick={(e: MouseEvent) => openShallow(e, resolve('profile/delete'), 'deleteAccount')}
		/>
	</Group>
</div>

<FormScreen title={es.ui.name} bind:open={nameOpen} onclose={() => (nameOpen = false)}>
	<FormShell
		action="?/name"
		onfailure={(d: { errors?: { name?: string } }) => (nameError = d.errors?.name)}
		onsaved={closeAfterSave(() => (nameOpen = false))}
		canSave={!!draft.trim() && draft.trim() !== name}
		cancel={false}
	>
		<Group outlineErrors>
			<li class:bad={!!nameError}>
				<Field
					id="name"
					name="name"
					label={es.ui.name}
					bind:value={draft}
					maxlength={USER_NAME_MAX_LENGTH}
					autocomplete="name"
					error={nameError}
				/>
			</li>
		</Group>
	</FormShell>
</FormScreen>

<style>
	.page {
		display: flex;
		flex-direction: column;
		gap: var(--space-5);
	}

	.who {
		display: flex;
		align-items: center;
		gap: var(--space-4);
		min-width: 0;
	}

	.initials {
		display: grid;
		flex: none;
		place-items: center;
		width: var(--size-hero);
		height: var(--size-hero);
		border-radius: var(--radius-pill);
		background: var(--primary);
		color: var(--on-primary);
		font-size: var(--font-size-xl);
		font-weight: 600;
	}

	.who-text {
		display: flex;
		flex-direction: column;
		gap: var(--space-1);
		min-width: 0;
	}

	.name {
		font-size: var(--font-size-xl);
		font-weight: 600;
		line-height: 1.2;
		overflow-wrap: anywhere;
	}

	.email {
		color: var(--text-muted);
		font-size: var(--font-size-sm);
		overflow-wrap: anywhere;
	}

	.val {
		min-width: 0;
		max-width: 12rem;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		color: var(--text-muted);
		font-weight: 400;
	}

	.theme {
		padding: var(--space-3) var(--space-4);
	}
</style>
