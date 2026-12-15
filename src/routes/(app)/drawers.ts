import type { Component } from 'svelte';
import { resolve } from '$app/paths';
import type { RouteId } from '$app/types';
import { es } from '#lib/copy/es.ts';
import type { PageData as NewRuleData } from './plan/recurring/new/$types';
import type { PageData as NewLimitData } from './plan/limits/new/$types';
import type { PageData as PasswordData } from './profile/password/$types';
import type { PageData as DeleteData } from './profile/delete/$types';

/**
 * A drawer that is one form in a FormScreen, which the (app) layout renders itself: its `title` and
 * the form's `props` come from the route's data; a save closes it and toasts `toast` (es.ui.saved
 * by default), or with `follow` follows the action's redirect.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type FormDrawer<D, P extends Record<string, any>, R extends RouteId = RouteId> = {
	route: RouteId;
	parent: R;
	component: () => Promise<{ default: Component<P> }>;
	title: (data: D) => string;
	props: (data: D) => P;
	toast?: (data: D) => string;
	follow?: true;
	drawerProps?: { bare?: boolean };
};
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const form = <D, P extends Record<string, any>, R extends RouteId>(d: FormDrawer<D, P, R>) => d;

/**
 * Any entry: a FormDrawer, or a screen component the layout renders with `data` (the route's
 * preloaded load) and `onclose`.
 */
export type Drawer =
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	| FormDrawer<any, any>
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	| { route: RouteId; parent: RouteId; component: () => Promise<{ default: Component<any> }> };

/**
 * Routes that open as a drawer over the current screen (shallow routing): key -> the route, the
 * screen a direct load opens it over, and its screen component or form. A plain link to a drawer
 * route opens it (the layout catches the click), so call sites only write the `href`. A drawer has
 * no full page: its +page.svelte is empty, and a direct load redirects to `parent?drawer=<url>`
 * (hooks.server.ts). Adding one is a route folder and an entry here. `App.PageState` derives from this.
 */
export const drawers = {
	newMovement: {
		route: '/(app)/movements/new',
		parent: '/(app)',
		component: () => import('./movements/new/NewMovementScreen.svelte')
	},
	movement: {
		route: '/(app)/movements/[id]',
		parent: '/(app)/movements',
		component: () => import('./movements/[id]/MovementScreen.svelte')
	},
	rule: {
		route: '/(app)/plan/recurring/[id]',
		parent: '/(app)/plan',
		component: () => import('./plan/recurring/[id]/RuleScreen.svelte')
	},
	newRule: form({
		route: '/(app)/plan/recurring/new',
		parent: '/(app)/plan',
		component: () => import('./plan/recurring/RecurringForm.svelte'),
		title: (d) =>
			d.type === 'income' ? es.plan.recurring.newIncome : es.plan.recurring.newOutcome,
		props: (d: NewRuleData) => ({
			initial: d.initial,
			accounts: d.accounts,
			categories: d.categories,
			type: d.type
		}),
		drawerProps: { bare: true }
	}),
	limit: {
		route: '/(app)/plan/limits/[categoryId]',
		parent: '/(app)/plan',
		component: () => import('./plan/limits/[categoryId]/LimitScreen.svelte')
	},
	newLimit: form({
		route: '/(app)/plan/limits/new',
		parent: '/(app)/plan',
		component: () => import('./plan/limits/LimitForm.svelte'),
		title: () => es.plan.limits.new,
		props: (d: NewLimitData) => ({ categories: d.categories, initial: d.initial }),
		drawerProps: { bare: true }
	}),
	savings: {
		route: '/(app)/plan/savings',
		parent: '/(app)/plan',
		component: () => import('./plan/savings/SavingsScreen.svelte')
	},
	account: {
		route: '/(app)/accounts/[id]',
		parent: '/(app)/accounts',
		component: () => import('./accounts/[id]/AccountScreen.svelte')
	},
	newAccount: form({
		route: '/(app)/accounts/new',
		parent: '/(app)/accounts',
		component: () => import('#lib/components/accounts/AccountForm.svelte'),
		title: () => es.accounts.new,
		props: () => ({ initial: {} })
	}),
	category: {
		route: '/(app)/categories/[id]',
		parent: '/(app)/categories',
		component: () => import('./categories/[id]/CategoryScreen.svelte')
	},
	newCategory: form({
		route: '/(app)/categories/new',
		parent: '/(app)/categories',
		component: () => import('#lib/components/categories/CategoryForm.svelte'),
		title: () => es.categories.new,
		props: () => ({ initial: { kind: 'outcome' } })
	}),
	password: form({
		route: '/(app)/profile/password',
		parent: '/(app)/profile',
		component: () => import('./profile/password/PasswordForm.svelte'),
		title: (d) =>
			d.reauthMode === 'password' ? es.profile.password.title : es.profile.password.createTitle,
		props: (d: PasswordData) => ({ reauthMode: d.reauthMode }),
		toast: (d) =>
			d.reauthMode === 'password' ? es.profile.password.changed : es.profile.password.created
	}),
	deleteAccount: form({
		route: '/(app)/profile/delete',
		parent: '/(app)/profile',
		component: () => import('./profile/delete/DeleteForm.svelte'),
		title: () => es.profile.delete.title,
		props: (d: DeleteData) => ({ reauthMode: d.reauthMode, email: d.email }),
		follow: true
	}),
	importItem: {
		route: '/(app)/imports/[id]',
		parent: '/(app)/imports',
		component: () => import('./imports/[id]/ImportItemScreen.svelte')
	}
} satisfies Record<string, Drawer>;

export type DrawerKey = keyof typeof drawers;

export const DRAWER_KEYS = Object.keys(drawers) as DrawerKey[];

/** The preloaded route data a drawer is opened with (nothing when it takes none). */
export type DrawerStates = {
	[K in DrawerKey]?: (typeof drawers)[K] extends { props: (data: infer D) => unknown }
		? unknown extends D
			? object
			: D
		: Awaited<ReturnType<(typeof drawers)[K]['component']>>['default'] extends Component<infer P>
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
