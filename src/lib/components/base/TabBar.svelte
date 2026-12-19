<script lang="ts">
	import { es } from '#lib/copy/es.ts';
	import Icon from '#lib/components/Icon.svelte';
	import { MAIN_NAV, NEW_MOVEMENT_HREF, isActive } from '#lib/nav.ts';
	import { markReplace } from '#lib/nav-stack.svelte.ts';

	/** Floating glass tab bar (phones and tablets; desktop has SideNav): the four main screens plus "Nuevo movimiento". */
	const PRESS =
		'no-underline active:scale-96 motion-safe:transition motion-safe:duration-(--dur-fast) motion-safe:ease-out';
</script>

<nav
	aria-label={es.ui.mainNav}
	class="fixed inset-x-4 bottom-(--tabbar-bottom) z-10 mx-auto flex max-w-content items-center gap-3 lg:hidden"
>
	<div
		class="flex h-tabbar min-w-0 flex-1 rounded-full bg-card/62 p-1 shadow-glass backdrop-blur-glass backdrop-saturate-180 no-glass:bg-card no-glass:backdrop-filter-none"
	>
		<!-- eslint-disable svelte/no-navigation-without-resolve -- MAIN_NAV hrefs are resolved in #lib/nav.ts -->
		{#each MAIN_NAV as item (item.href)}
			<a
				href={item.href}
				class={[
					'flex min-h-control min-w-0 flex-auto items-center justify-center rounded-full text-muted-foreground aria-[current=page]:bg-muted aria-[current=page]:text-primary',
					PRESS
				]}
				data-tab-link
				data-sveltekit-replacestate
				onclick={markReplace}
				aria-label={item.label}
				title={item.label}
				aria-current={isActive(item.path) ? 'page' : undefined}
			>
				<Icon name={item.icon} size="lg" />
			</a>
		{/each}
		<!-- eslint-enable svelte/no-navigation-without-resolve -->
	</div>

	<a
		href={NEW_MOVEMENT_HREF}
		class={[
			'inline-flex size-tabbar flex-none items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lift',
			PRESS
		]}
		aria-label={es.ui.newMovement}
	>
		<Icon name="plus" size="lg" />
	</a>
</nav>
