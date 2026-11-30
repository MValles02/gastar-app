<script lang="ts">
	import Group from '#lib/components/base/Group.svelte';
	import Row from '#lib/components/base/Row.svelte';
	import SectionLabel from '#lib/components/base/SectionLabel.svelte';
	import { resolve } from '$app/paths';
	import { enhance } from '$app/forms';
	import { autosave } from '#lib/autosave.ts';
	import { openShallow } from '#lib/open-shallow.ts';
	import Header from '#lib/components/base/Header.svelte';
	import InlineText from '#lib/components/InlineText.svelte';
	import Segmented from '#lib/components/base/Segmented.svelte';
	import Button from '#lib/components/base/Button.svelte';
	import { es } from '#lib/copy/es.ts';
	import { USER_NAME_MAX_LENGTH } from '#lib/constants.ts';
	import { applyTheme, THEMES } from '#lib/theme.ts';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	// A save sets the name at once; a reload (Deshacer) brings the stored one back in.
	let name = $derived(data.user.name);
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

	async function saveName(next: string) {
		if (next.trim() === name) return null;
		return autosave<{ name: string }>({
			path: '?/name',
			fields: { name: next },
			previous: { name },
			apply: (res) => (name = res.name)
		});
	}
</script>

<svelte:head>
	<title>{es.ui.docTitle(es.profile.title)}</title>
</svelte:head>

<Header title={es.profile.title} back={{ href: resolve(''), label: es.profile.back }} />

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
	{#snippet nameValue()}
		<span class="name-edit">
			<InlineText
				label={es.ui.name}
				value={name}
				maxlength={USER_NAME_MAX_LENGTH}
				onsave={saveName}
			>
				{#snippet display()}<span class="val">{name}</span>{/snippet}
			</InlineText>
		</span>
	{/snippet}

	<section aria-labelledby="profile-data">
		<SectionLabel id="profile-data" text={es.profile.sections.data} />
		<Group>
			<Row
				href={resolve('accounts')}
				glyph={{ icon: 'accounts', tone: 'neutral' }}
				title={es.accounts.title}
				trailing={accountsCount}
				chevron
			/>
			<Row
				href={resolve('categories')}
				glyph={{ icon: 'categories', tone: 'neutral' }}
				title={es.categories.title}
				trailing={categoriesCount}
				chevron
			/>
			<Row
				href={resolve('profile/vinculaciones')}
				glyph={{ icon: 'link', tone: 'neutral' }}
				title={es.profile.links.title}
				chevron
			/>
		</Group>
	</section>

	<section aria-labelledby="profile-account">
		<SectionLabel id="profile-account" text={es.profile.sections.account} />
		<Group>
			<Row glyph={{ icon: 'profile', tone: 'neutral' }} title={es.ui.name} trailing={nameValue} />
			<Row
				href={resolve('profile/password')}
				glyph={{ icon: 'lock', tone: 'neutral' }}
				title={data.hasPassword ? es.profile.password.row : es.profile.password.createRow}
				chevron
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

					{#if form?.formError}
						<p class="error" role="alert">{form.formError}</p>
					{/if}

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

	/* The 44px tap target would push the value below the row's first line: center it on the title. */
	.name-edit {
		display: block;
		margin-block: calc((1.25rem - var(--tap-target)) / 2);
	}

	.theme {
		padding: var(--space-3) var(--space-4);
	}

	.error {
		padding-top: var(--space-3);
		color: var(--negative);
		font-size: var(--font-size-sm);
	}
</style>
