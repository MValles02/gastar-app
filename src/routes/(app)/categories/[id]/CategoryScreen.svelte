<script lang="ts">
	import { resolve } from '$app/paths';
	import { toCategoryIconKey, toneOf } from '#lib/appearance.ts';
	import { signTone } from '#lib/money.ts';
	import { openShallow } from '#lib/open-shallow.ts';
	import { es } from '#lib/copy/es.ts';
	import CategoryForm from '#lib/components/categories/CategoryForm.svelte';
	import DetailLifecycle from '#lib/components/DetailLifecycle.svelte';
	import FormScreen from '#lib/components/forms/FormScreen.svelte';
	import { closeAfterSave } from '#lib/components/forms/form-enhance.ts';
	import MonthNav from '#lib/components/MonthNav.svelte';
	import Amount from '#lib/components/base/Amount.svelte';
	import Glyph from '#lib/components/base/Glyph.svelte';
	import type { PageData } from './$types';

	/**
	 * A category's drawer: its net for a month, the category form (Guardar posts `?/update`), then
	 * Movimientos, Archivar / Desarchivar and Eliminar.
	 */
	let { data, onclose }: { data: PageData; onclose: () => void } = $props();

	const c = $derived(data.category);
	const path = $derived(resolve(`categories/${c.id}`));
	const monthHref = (ym: string) => resolve(`categories/${c.id}?month=${ym}`);
</script>

<FormScreen title={c.name} {onclose} onsaved={closeAfterSave(onclose)}>
	<div class="detail">
		<section class="hero" class:archived={c.archived} aria-label={es.categories.hero.label}>
			<Glyph icon={toCategoryIconKey(c.icon) ?? 'categories'} tone={toneOf(c.color)} size="hero" />
			{#if data.nets.length === 0}
				<p class="name">{es.categories.hero.empty}</p>
			{:else}
				{#each data.nets as n (n.currency)}
					<Amount
						size={data.nets.length === 1 ? 'hero' : 'row'}
						as="p"
						cents={-n.net}
						currency={n.currency}
						tone={c.kind === 'income'
							? 'income'
							: c.kind === 'outcome'
								? 'expense'
								: signTone(-n.net)}
					/>
				{/each}
			{/if}
		</section>

		<!-- Without JS the arrows are plain links to the page's own month. -->
		<div class="month-nav">
			<MonthNav
				label={data.nav.label}
				prevHref={monthHref(data.nav.prev)}
				nextHref={data.nav.isCurrent ? null : monthHref(data.nav.next)}
				onnavigate={(e, href) => openShallow(e, href, 'category', { replace: true })}
			/>
		</div>

		<CategoryForm
			initial={data.values}
			action="{path}?/update"
			disabledKinds={data.disabledKinds}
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
</FormScreen>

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

	.month-nav {
		display: flex;
		justify-content: center;
	}
</style>
