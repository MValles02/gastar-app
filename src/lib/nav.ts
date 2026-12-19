import { page } from '$app/state';
import { resolve } from '$app/paths';
import type { IconName } from '#lib/components/Icon.svelte';
import { es } from '#lib/copy/es.ts';
import { NEW_MOVEMENT_PATH } from '#lib/movement.ts';

type NavItem = { href: string; path: string; label: string; icon: IconName };

/** The four main screens: the tab bar on phones, the side menu on desktop. */
export const MAIN_NAV: readonly NavItem[] = [
	{ href: resolve(''), path: '/', label: es.ui.tabs.home, icon: 'home' },
	{
		href: resolve('movements'),
		path: '/movements',
		label: es.ui.tabs.movements,
		icon: 'movements'
	},
	{ href: resolve('plan'), path: '/plan', label: es.ui.tabs.plan, icon: 'plan' },
	{ href: resolve('reports'), path: '/reports', label: es.ui.tabs.reports, icon: 'chart' }
];

/** Screens phones reach from inside another one; the desktop side menu lists them too. */
export const MORE_NAV: readonly NavItem[] = [
	{ href: resolve('imports'), path: '/imports', label: es.imports.inbox.title, icon: 'file-up' },
	{ href: resolve('accounts'), path: '/accounts', label: es.accounts.title, icon: 'accounts' },
	{
		href: resolve('categories'),
		path: '/categories',
		label: es.categories.title,
		icon: 'categories'
	},
	{
		href: resolve('profile/vinculaciones'),
		path: '/profile/vinculaciones',
		label: es.profile.links.title,
		icon: 'link'
	}
];

export const NEW_MOVEMENT_HREF = resolve('movements/new');

/** Whether `path` is the current screen or one of its sub-pages (Nuevo movimiento is not Movimientos). */
export function isActive(path: string): boolean {
	const pathname = page.url.pathname;
	if (path === '/') return pathname === '/';
	if (path === '/movements' && pathname === NEW_MOVEMENT_PATH) return false;
	return pathname === path || pathname.startsWith(`${path}/`);
}
