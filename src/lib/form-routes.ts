import type { RouteId } from '$app/types';

/**
 * Form pages (sticky action bar at the bottom): toasts show at the top instead. Any open drawer does the
 * same (`drawers.open`); detail pages edit inline and have no bar, so they keep toasts at the bottom.
 */
export const FORM_ROUTES: ReadonlySet<string> = new Set<RouteId>(['/(app)/plan/setup']);

/** Routes that show the tab bar and the add-movement FAB. */
export const TAB_ROUTES: ReadonlySet<string> = new Set<RouteId>([
	'/(app)',
	'/(app)/movements',
	'/(app)/plan',
	'/(app)/reports'
]);
