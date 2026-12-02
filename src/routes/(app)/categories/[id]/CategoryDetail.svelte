<script lang="ts">
	import { resolve } from '$app/paths';
	import { CATEGORY_ICONS, toCategoryIconKey, toneOf, toSwatchKey } from '#lib/appearance.ts';
	import { autosaveChanged } from '#lib/autosave.ts';
	import { NAME_MAX_LENGTH } from '#lib/constants.ts';
	import { signTone } from '#lib/money.ts';
	import { openShallow } from '#lib/open-shallow.ts';
	import CategoryKindRow from '#lib/components/categories/CategoryKindRow.svelte';
	import DetailLifecycle from '#lib/components/DetailLifecycle.svelte';
	import IconColorDrawer from '#lib/components/IconColorDrawer.svelte';
	import InlineText from '#lib/components/InlineText.svelte';
	import Amount from '#lib/components/base/Amount.svelte';
	import CircleButton from '#lib/components/base/CircleButton.svelte';
	import Glyph from '#lib/components/base/Glyph.svelte';
	import Group from '#lib/components/base/Group.svelte';
	import Row from '#lib/components/base/Row.svelte';
	import { es } from '#lib/copy/es.ts';
	import type { PageData } from './$types';

	type Detail = Pick<PageData, 'category' | 'disabledKinds'>;

	/**
	 * A category's detail and edit in one: tapping a row changes it and every change saves on its own
	 * (`?/update`) with a Deshacer toast. Archivar / Desarchivar and Eliminar (with confirm) sit below.
	 * Lives over the screen it was opened from as a drawer (shallow route).
	 */
	let {
		data,
		detail,
		onsaved
	}: {
		data: PageData;
		detail: Detail;
		/** A save's (or undo's) stored category. */
		onsaved: (next: Detail) => void;
	} = $props();

	const c = $derived(detail.category);
	const path = $derived(resolve(`categories/${c.id}`));
	const monthHref = (ym: string) => resolve(`categories/${c.id}?month=${ym}`);

	// What the update action stores, as the strings it takes.
	const values = $derived<Record<string, string>>({
		name: c.name,
		icon: toCategoryIconKey(c.icon) ?? '',
		color: toSwatchKey(c.color) ?? 'green',
		kind: c.kind ?? ''
	});

	const save = (fields: Record<string, string>) =>
		autosaveChanged<Detail>(`${path}?/update`, values, fields, onsaved);
	let iconOpen = $state(false);
	let iconError = $state('');
</script>

<div class="detail">
	<section class="hero" class:archived={c.archived} aria-label={es.categories.hero.label}>
		<Glyph icon={toCategoryIconKey(c.icon) ?? 'categories'} tone={toneOf(c.color)} size="hero" />
		<p class="name">{c.name}</p>
		{#if data.nets.length === 0}
			<p class="name">{es.categories.hero.empty}</p>
		{:else}
			{#each data.nets as n (n.currency)}
				<Amount
					size={data.nets.length === 1 ? 'hero' : 'row'}
					as="p"
					cents={-n.net}
					currency={n.currency}
					tone={signTone(-n.net)}
				/>
			{/each}
		{/if}
	</section>

	<!-- Without JS the arrows are plain links to the page's own month. -->
	<div class="months">
		<CircleButton
			icon="chevron-left"
			label={es.ui.prevMonth}
			href={monthHref(data.nav.prev)}
			onclick={(e) => openShallow(e, monthHref(data.nav.prev), 'category', { replace: true })}
		/>
		<span class="month">{data.nav.label}</span>
		{#if data.nav.isCurrent}
			<CircleButton icon="chevron-right" label={es.ui.nextMonth} disabled />
		{:else}
			<CircleButton
				icon="chevron-right"
				label={es.ui.nextMonth}
				href={monthHref(data.nav.next)}
				onclick={(e) => openShallow(e, monthHref(data.nav.next), 'category', { replace: true })}
			/>
		{/if}
	</div>

	<Group>
		<Row title={es.ui.name}>
			{#snippet trailing()}
				<InlineText
					label={es.ui.name}
					value={values.name}
					maxlength={NAME_MAX_LENGTH}
					required
					onsave={(name) => save({ name })}
				>
					{#snippet display()}{c.name}{/snippet}
				</InlineText>
			{/snippet}
		</Row>
		<Row
			title={es.ui.iconColor.title}
			onclick={() => (iconOpen = true)}
			haspopup
			chevron
			error={iconError}
		>
			{#snippet trailing()}<Glyph
					icon={toCategoryIconKey(c.icon) ?? 'categories'}
					tone={toneOf(c.color)}
					size="chip"
				/>{/snippet}
		</Row>
		<CategoryKindRow
			kind={values.kind}
			disabled={detail.disabledKinds}
			save={(kind) => save({ kind })}
		/>
	</Group>

	<IconColorDrawer
		bind:open={iconOpen}
		icons={CATEGORY_ICONS}
		icon={toCategoryIconKey(c.icon) ?? 'tag'}
		color={toSwatchKey(c.color) ?? 'green'}
		onpick={async (pick) => (iconError = (await save(pick)) ?? '')}
	/>

	<DetailLifecycle
		{path}
		sheet="category"
		can={data.actions}
		messages={{
			archive: es.lifecycle.archive,
			archiveTitle: es.lifecycle.category.archiveTitle,
			archiveBody: es.lifecycle.category.archiveBody,
			unarchive: es.lifecycle.unarchive,
			deleteTitle: es.lifecycle.category.deleteTitle,
			deleteBody: es.lifecycle.category.deleteBody
		}}
		movementsHref={resolve(`movements?category=${c.id}&all=1`)}
	/>
</div>

<style>
	.detail {
		display: flex;
		flex-direction: column;
		gap: var(--space-5);
	}

	.hero {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--space-2);
		text-align: center;
	}

	.hero.archived {
		opacity: var(--opacity-dimmed);
	}

	.hero > :global(.amount) {
		align-self: stretch;
	}

	.name {
		margin: 0;
		color: var(--text-muted);
	}

	.months {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-3);
		padding: var(--space-1);
		background: var(--surface);
		border-radius: var(--radius-pill);
	}

	.month {
		font-weight: 600;
	}
</style>
