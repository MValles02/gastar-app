import type { Component } from 'svelte';
import { resolve } from '$app/paths';
import type { RouteId } from '$app/types';

/**
 * Routes that open as a drawer over the current screen (shallow routing): key -> the route, the
 * screen a direct load opens it over, and its screen component, which the (app) layout renders with
 * `data` (the route's preloaded load) and `onclose`. A plain link to a drawer route opens it (the
 * layout catches the click), so call sites only write the `href`. A drawer has no full page: its
 * +page.svelte is empty, and a direct load redirects to `parent?drawer=<url>` (hooks.server.ts).
 * Adding one is a route folder and a line here. `App.PageState` derives from this.
 */
export const drawers = {
	newMovement: {
		route: '/(app)/movements/new',
		parent: '/(app)',
		screen: () => import('./movements/new/NewMovementScreen.svelte')
	},
	movement: {
		route: '/(app)/movements/[id]',
		parent: '/(app)/movements',
		screen: () => import('./movements/[id]/MovementScreen.svelte')
	},
	rule: {
		route: '/(app)/plan/recurring/[id]',
		parent: '/(app)/plan',
		screen: () => import('./plan/recurring/[id]/RuleScreen.svelte')
	},
	newRule: {
		route: '/(app)/plan/recurring/new',
		parent: '/(app)/plan',
		screen: () => import('./plan/recurring/new/NewRuleScreen.svelte')
	},
	limit: {
		route: '/(app)/plan/limits/[categoryId]',
		parent: '/(app)/plan',
		screen: () => import('./plan/limits/[categoryId]/LimitScreen.svelte')
	},
	newLimit: {
		route: '/(app)/plan/limits/new',
		parent: '/(app)/plan',
		screen: () => import('./plan/limits/new/NewLimitScreen.svelte')
	},
	savings: {
		route: '/(app)/plan/savings',
		parent: '/(app)/plan',
		screen: () => import('./plan/savings/SavingsScreen.svelte')
	},
	account: {
		route: '/(app)/accounts/[id]',
		parent: '/(app)/accounts',
		screen: () => import('./accounts/[id]/AccountScreen.svelte')
	},
	newAccount: {
		route: '/(app)/accounts/new',
		parent: '/(app)/accounts',
		screen: () => import('./accounts/new/NewAccountScreen.svelte')
	},
	category: {
		route: '/(app)/categories/[id]',
		parent: '/(app)/categories',
		screen: () => import('./categories/[id]/CategoryScreen.svelte')
	},
	newCategory: {
		route: '/(app)/categories/new',
		parent: '/(app)/categories',
		screen: () => import('./categories/new/NewCategoryScreen.svelte')
	},
	password: {
		route: '/(app)/profile/password',
		parent: '/(app)/profile',
		screen: () => import('./profile/password/PasswordScreen.svelte')
	},
	deleteAccount: {
		route: '/(app)/profile/delete',
		parent: '/(app)/profile',
		screen: () => import('./profile/delete/DeleteAccountScreen.svelte')
	},
	importItem: {
		route: '/(app)/imports/[id]',
		parent: '/(app)/imports',
		screen: () => import('./imports/[id]/ImportItemScreen.svelte')
	}
} satisfies Record<
	string,
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	{ route: RouteId; parent: RouteId; screen: () => Promise<{ default: Component<any> }> }
>;

export type DrawerKey = keyof typeof drawers;

export const DRAWER_KEYS = Object.keys(drawers) as DrawerKey[];

/** The preloaded route data a drawer is opened with (nothing when it takes none). */
export type DrawerStates = {
	[K in DrawerKey]?: Awaited<
		ReturnType<(typeof drawers)[K]['screen']>
	>['default'] extends Component<infer P>
		? P extends { data: infer D }
			? D
			: object
		: never;
};

/** Query param a direct load of a drawer URL is redirected with: the drawer path + search. */
export const DRAWER_PARAM = 'drawer';

export function drawerOf(routeId: string | null): DrawerKey | null {
	return DRAWER_KEYS.find((k) => drawers[k].route === routeId) ?? null;
}

// Each drawer route as a pathname pattern, static ones first (`/movements/new` before `/movements/[id]`).
const PATTERNS = DRAWER_KEYS.map((key) => {
	const path = drawers[key].route.replace('/(app)', '');
	return {
		key,
		re: new RegExp(`^${path.replace(/\[\w+\]/g, '[^/]+')}/?$`),
		dynamic: path.includes('[')
	};
}).sort((a, b) => Number(a.dynamic) - Number(b.dynamic));

/** The drawer a same-origin pathname opens, or null. */
export const drawerAt = (pathname: string): DrawerKey | null =>
	PATTERNS.find((p) => p.re.test(pathname))?.key ?? null;

/** The parent screen URL that opens drawer `key` for `url` (a drawer route URL, the `?/action` part dropped). */
export function drawerHref(key: DrawerKey, url: Pick<URL, 'pathname' | 'search'>): string {
	const params = new URLSearchParams(url.search);
	for (const name of [...params.keys()]) if (name.startsWith('/')) params.delete(name);
	const search = params.toString();
	const target = url.pathname + (search ? `?${search}` : '');
	return `${resolve(drawers[key].parent)}?${DRAWER_PARAM}=${encodeURIComponent(target)}`;
}
