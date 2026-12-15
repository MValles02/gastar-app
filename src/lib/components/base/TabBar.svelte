<script lang="ts">
	import { NEW_MOVEMENT_PATH } from '#lib/movement.ts';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { es } from '#lib/copy/es.ts';
	import Icon from '#lib/components/Icon.svelte';
	import { markReplace } from '#lib/nav-stack.svelte.ts';

	/** Floating glass tab bar: the four main screens plus the "Nuevo movimiento" button. */
	const navItems = [
		{ href: resolve(''), path: '/', label: es.ui.tabs.home, icon: 'home' },
		{
			href: resolve('movements'),
			path: '/movements',
			label: es.ui.tabs.movements,
			icon: 'movements'
		},
		{ href: resolve('plan'), path: '/plan', label: es.ui.tabs.plan, icon: 'plan' },
		{ href: resolve('reports'), path: '/reports', label: es.ui.tabs.reports, icon: 'chart' }
	] as const;
	const newMovementHref = resolve('movements/new');

	function isActive(path: string): boolean {
		const pathname = page.url.pathname;
		if (path === '/') return pathname === '/';
		if (path === '/movements' && pathname === NEW_MOVEMENT_PATH) return false;
		return pathname === path || pathname.startsWith(`${path}/`);
	}

	const PRESS =
		'no-underline active:scale-96 motion-safe:transition motion-safe:duration-(--dur-fast) motion-safe:ease-out';
</script>

<nav
	aria-label={es.ui.mainNav}
	class="fixed inset-x-4 bottom-(--tabbar-bottom) z-10 mx-auto flex max-w-content items-center gap-3"
>
	<div
		class="flex h-tabbar min-w-0 flex-1 rounded-full bg-card/62 p-1 shadow-glass backdrop-blur-glass backdrop-saturate-180 no-glass:bg-card no-glass:backdrop-filter-none"
	>
		{#each navItems as item (item.href)}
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
	</div>

	<a
		href={newMovementHref}
		class={[
			'inline-flex size-tabbar flex-none items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lift',
			PRESS
		]}
		aria-label={es.ui.newMovement}
	>
		<Icon name="plus" size="lg" />
	</a>
</nav>
