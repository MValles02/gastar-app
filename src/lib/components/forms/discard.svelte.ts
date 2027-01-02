import { POP_TIMEOUT_MS } from '#lib/constants.ts';

/** The guards of the mounted FormScreens, the topmost drawer last. */
const guards: DiscardGuard[] = [];

/** One FormScreen's unsaved changes: leaving it asks first ("¿Descartar los cambios?") while its form has any. */
export class DiscardGuard {
	/** The confirm dialog is open. */
	asking = $state(false);
	#forms: (() => boolean)[] = [];
	#leave: () => void = () => {};

	/** Lists the guard while its screen is mounted; returns the cleanup. */
	mount() {
		guards.push(this);
		return () => void guards.splice(guards.indexOf(this), 1);
	}

	/** Adds a form by its "has unsaved changes" check; returns the cleanup. */
	watch(changed: () => boolean) {
		this.#forms.push(changed);
		return () => void this.#forms.splice(this.#forms.indexOf(changed), 1);
	}

	dirty = () => this.#forms.some((changed) => changed());

	/** Runs `leave` right away, or once the user agrees to lose the changes. */
	leave(leave: () => void) {
		if (!this.dirty()) return leave();
		this.#leave = leave;
		this.asking = true;
	}

	discard() {
		this.asking = false;
		this.#leave();
	}
}

/** A `history.go` of our own is under way: its popstate is not the user leaving. */
let ours = false;
let timer: ReturnType<typeof setTimeout> | undefined;

/** `history.go` for the app's own moves (a drawer that closes itself, "up"), which never ask. */
export function popHistory(delta: number) {
	ours = true;
	clearTimeout(timer);
	timer = setTimeout(() => (ours = false), POP_TIMEOUT_MS);
	history.go(delta);
}

/**
 * Asks before the back button or gesture drops unsaved changes. The browser has already moved by the
 * time popstate fires and a shallow route has no `beforeNavigate`, so this hides the event from
 * SvelteKit (capture runs before its listener), steps forward again and asks.
 */
export function guardBack() {
	const onpopstate = (e: PopStateEvent) => {
		if (ours) {
			ours = false;
			return;
		}
		const guard = guards.findLast((g) => g.dirty());
		if (!guard) return;
		e.stopImmediatePropagation();
		popHistory(1);
		guard.leave(() => popHistory(-1));
	};
	addEventListener('popstate', onpopstate, { capture: true });
	return () => removeEventListener('popstate', onpopstate, { capture: true });
}
