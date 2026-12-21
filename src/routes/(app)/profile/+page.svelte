<script lang="ts">
	import Group from '#lib/components/base/Group.svelte';
	import Row from '#lib/components/base/Row.svelte';
	import SectionLabel from '#lib/components/base/SectionLabel.svelte';
	import { resolve } from '$app/paths';
	import { enhance } from '$app/forms';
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

	const VAL = 'block max-w-24 truncate sm:max-w-48 font-normal text-muted-foreground';
</script>

<svelte:head>
	<title>{es.ui.docTitle(es.profile.title)}</title>
</svelte:head>

<Header title={es.profile.title} back={resolve('')} />

<div class="flex flex-col gap-6">
	<div class="flex min-w-0 items-center gap-4">
		<span
			class="grid size-hero flex-none place-items-center rounded-full bg-primary font-size-page font-semibold text-primary-foreground"
			aria-hidden="true"
		>
			{initials}
		</span>
		<p class="flex min-w-0 flex-col gap-1">
			<span class="font-size-page leading-heading font-semibold wrap-anywhere">{name}</span>
			<span class="font-size-sm text-muted-foreground wrap-anywhere">{data.user.email}</span>
		</p>
	</div>

	{#snippet accountsCount()}<span class={VAL}>{data.counts.accounts}</span>{/snippet}
	{#snippet categoriesCount()}<span class={VAL}>{data.counts.categories}</span>{/snippet}
	{#snippet nameValue()}<span class={VAL}>{name}</span>{/snippet}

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
					class="px-4 py-3"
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
		/>
	</Group>
</div>

<FormScreen title={es.ui.name} bind:open={nameOpen} onclose={() => (nameOpen = false)}>
	<FormShell
		action="?/name"
		onfailure={(d: { errors?: { name?: string } }) => (nameError = d.errors?.name)}
		onsaved={closeAfterSave(() => (nameOpen = false))}
		canSave={!!draft.trim() && draft.trim() !== name}
	>
		<Group outlineErrors>
			<li data-invalid={!!nameError || undefined}>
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
