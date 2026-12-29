import { getContext, setContext, tick } from 'svelte';
import { toast } from 'svelte-sonner';
import { refreshAll } from '$app/navigation';
import { es } from '#lib/copy/es.ts';
import type { DiscardGuard } from './discard.svelte.ts';

/** After a failed submit, focus the first invalid field (inputs, or picker triggers showing an error). */
export function focusFirstError(root: ParentNode = document) {
	return tick().then(() =>
		root
			.querySelector<HTMLElement>(
				'form [aria-invalid="true"], form button[aria-describedby$="-error"]'
			)
			?.focus()
	);
}

/**
 * What a FormScreen shares with the form inside it: FormShell reads `variant` and `onsaved` as
 * defaults (explicit props win), DetailLifecycle closes the drawer with `onclose`, and form
 * components read `variant` to lay themselves out for the drawer.
 */
type FormScreenContext = {
	variant: 'page' | 'drawer';
	/** Drawer: closes it. */
	onclose?: () => void;
	/** Drawer: the action redirected to `location` (the save succeeded). */
	onsaved?: (location: string) => unknown;
	/** Drawer: asks before unsaved changes are lost. */
	guard?: DiscardGuard;
};

const FORM_SCREEN = Symbol('form-screen');

export const setFormScreen = (screen: FormScreenContext) => setContext(FORM_SCREEN, screen);

/** The enclosing FormScreen's context; a form outside one is a page form. */
export const formScreen = (): FormScreenContext =>
	getContext<FormScreenContext | undefined>(FORM_SCREEN) ?? { variant: 'page' };

/**
 * A drawer form's `onsaved`: refreshes the loads, closes the drawer, then toasts. The refresh runs
 * before the pop, because a popstate landing first reuses the stale loads; `refreshAll` keeps the
 * shallow-route state (invalidateAll would reset it).
 */
export function closeAfterSave(onclose: () => void, message: string = es.ui.saved) {
	return async () => {
		await refreshAll();
		onclose();
		toast.success(message);
	};
}

/**
 * The `onsaved` of a page form that saves in place (FormShell `inPlace`; its action redirects to
 * the page itself): refresh the loads and toast, the page stays.
 */
export async function savedInPlace() {
	await refreshAll();
	toast.success(es.ui.saved);
}

/**
 * A drawer's delete ConfirmDialog `ondone`: a redirect means it was deleted, so refresh the loads
 * (`refreshAll` keeps the shallow-route state; invalidateAll would reset it) and close; any other
 * answer calls `failed` and the drawer stays.
 */
export function closeAfterDelete(onclose: () => void, failed: () => void) {
	return async (type: string) => {
		if (type !== 'redirect') return failed();
		await refreshAll();
		onclose();
	};
}
