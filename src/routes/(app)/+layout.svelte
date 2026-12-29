<script lang="ts">
	import { onMount, type Component, type Snippet } from 'svelte';
	import { afterNavigate, goto } from '$app/navigation';
	import { page } from '$app/state';
	import { pullRefresh } from '#lib/pull-refresh.ts';
	import PullIndicator from '#lib/components/PullIndicator.svelte';
	import { TAB_ROUTES } from '#lib/form-routes.ts';
	import { replaceGoto, stripFlags } from '#lib/nav-stack.svelte.ts';
	import { openShallow } from '#lib/open-shallow.ts';
	import TabBar from '#lib/components/base/TabBar.svelte';
	import SideNav from '#lib/components/base/SideNav.svelte';
	import FormScreen from '#lib/components/forms/FormScreen.svelte';
	import { guardBack, popHistory } from '#lib/components/forms/discard.svelte.ts';
	import { closeAfterSave } from '#lib/components/forms/form-enhance.ts';
	import {
		DRAWER_KEYS,
		DRAWER_PARAM,
		drawerAt,
		drawerHref,
		drawerOf,
		drawers,
		type Drawer,
		type DrawerKey
	} from './drawers';
	const entries: Record<DrawerKey, Drawer> = drawers;

	let { children }: { children: Snippet } = $props();

	// Drawers are client-only (shallow routing), so they load on demand and are prefetched at idle:
	// opening one whose module has resolved renders synchronously.
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	let C = $state<Partial<Record<DrawerKey, Component<any>>>>({});
	const requested: Partial<Record<DrawerKey, true>> = {};
	function load(key: DrawerKey) {
		if (requested[key]) return;
		requested[key] = true;
		void drawers[key].component().then((m) => (C[key] = m.default));
	}
	$effect(() => {
		for (const key of DRAWER_KEYS) if (page.state[key]) load(key);
	});

	const showBar = $derived(TAB_ROUTES.has(page.route.id ?? ''));
	onMount(guardBack);
	onMount(() => {
		const prefetch = () => DRAWER_KEYS.forEach(load);
		if ('requestIdleCallback' in window) {
			const id = requestIdleCallback(prefetch);
			return () => cancelIdleCallback(id);
		}
		const id = setTimeout(prefetch, 2000);
		return () => clearTimeout(id);
	});

	afterNavigate(async ({ shallow, type }) => {
		if (shallow && type === 'goto') return;
		// A full load never restores `page.state`, but its history entry still carries the drawer state
		// it had when reloaded: wipe it, or closing a later drawer (history.back) lands on it and reopens it.
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- shallow goto keeps the current URL
		if (type === 'enter') await goto('', { shallow: true, replace: true, state: {} });
		// A drawer route has no page of its own: a navigation that reached one goes to its parent.
		const key = page.error ? null : drawerOf(page.route.id);
		if (key) await replaceGoto(drawerHref(key, page.url));
		else await openDrawerParam();
	});

	// A direct load of a drawer URL lands here as `?drawer=<path>` (hooks.server.ts): strip it and open
	// that drawer over this screen, so closing it (history.back) leaves the parent. Anything that is not
	// a same-origin path of a drawer whose parent is this screen is ignored.
	async function openDrawerParam() {
		const value = page.url.searchParams.get(DRAWER_PARAM);
		if (value === null) return;
		const target = new URL(value, location.origin);
		const key = value.startsWith('/') && !/^\/[/\\]/.test(value) ? drawerAt(target.pathname) : null;
		// A replace navigation, not replaceState: a shallow one leaves `page.url` (and the history entry's
		// pageUrl) with the param, so closing the drawer would reload it and open it again.
		await stripFlags([DRAWER_PARAM]);
		if (key && drawers[key].parent === page.route.id)
			await openShallow(null, target.pathname + target.search, key);
	}

	/** A plain click on a link to a drawer route opens the drawer over this screen. */
	function openDrawerLink(e: MouseEvent) {
		const a = (e.target as Element).closest('a[href]');
		if (!(a instanceof HTMLAnchorElement) || a.target || a.origin !== location.origin) return;
		const key = drawerAt(a.pathname);
		if (key) void openShallow(e, a.pathname + a.search, key);
	}
</script>

<!-- Catches clicks on the links inside (Enter on a link is a click too). -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="flex min-h-dvh flex-col lg:ps-sidebar" onclick={openDrawerLink}>
	<!-- The bottom padding clears the tab bar, or the page end on screens without it. -->
	<main
		class={[
			'mx-auto w-full max-w-content flex-1 px-gutter lg:max-w-desktop',
			showBar ? 'pb-page-end-bar' : 'pb-page-end'
		]}
		use:pullRefresh
	>
		{@render children()}
	</main>

	{#if showBar}<TabBar />{/if}
	<SideNav />
	<PullIndicator />
	{#each DRAWER_KEYS as key (key)}
		{@const Content = C[key]}
		{@const data = page.state[key]}
		{#if data && Content}
			{@const d = entries[key]}
			<!-- Every drawer's history entry goes away with the back gesture, its close controls, the scrim or Escape. -->
			{@const onclose = () => page.state[key] && popHistory(-1)}
			{#if 'title' in d}
				<FormScreen
					title={d.title(data)}
					{onclose}
					onsaved={d.follow ? undefined : closeAfterSave(onclose, d.toast?.(data))}
					drawerProps={d.drawerProps}
				>
					<Content {...d.props(data)} />
				</FormScreen>
			{:else}
				<Content {data} {onclose} />
			{/if}
		{/if}
	{/each}
</div>
