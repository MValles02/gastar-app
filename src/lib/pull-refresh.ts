import { refreshAll } from '$app/navigation';
import { toast } from 'svelte-sonner';
import { DUR_SLOW, MIN_SPIN_MS } from '#lib/constants.ts';
import { es } from '#lib/copy/es.ts';
import { reducedMotion } from '#lib/motion.ts';

/**
 * Pull-to-refresh for the installed iOS app, the one standalone mode with no native one
 * (`navigator.standalone` exists only on iOS). On a tab screen scrolled to the top, a downward drag
 * moves the content down with rubber-band resistance while its `<header>` stays put, uncovering
 * `PullIndicator`. Releasing past THRESHOLD_PX runs `refreshAll()` with the indicator spinning,
 * then the content settles back; below it, it springs back. Never while a drawer or dialog is open
 * or from a field. The root's `overscroll-behavior-y` is none while mounted, so iOS's own bounce
 * does not double ours.
 */
const THRESHOLD_PX = 72;
const HOLD_PX = 56;
/** The indicator's size: it starts sliding down once the gap is wider than it. */
const INDICATOR_PX = 32;
const LOCK_PX = 10;
const SPRING = `${DUR_SLOW}ms var(--ease-drawer)`;

const isIOSStandalone = () =>
	(navigator as Navigator & { standalone?: boolean }).standalone === true &&
	matchMedia('(display-mode: standalone)').matches;

/** iOS-style rubber band: travel `x` moves a shrinking fraction of it (`size`: the axis length). */
const rubber = (x: number, size: number) => (1 - 1 / ((x * 0.55) / size + 1)) * size;

export function pullRefresh(node: HTMLElement) {
	if (!isIOSStandalone()) return;
	let startX = 0;
	let startY = 0;
	let dy = 0;
	let state: 'idle' | 'pending' | 'pulling' | 'refreshing' = 'idle';
	let header: HTMLElement | null = null;
	let indicator: HTMLElement | null = null;
	let timer: ReturnType<typeof setTimeout> | undefined;

	function move(y: number, transition: string) {
		const motion = !reducedMotion();
		for (const [el, to] of [
			[node, y],
			[header, -y]
		] as const) {
			if (!el || !motion) continue;
			el.style.transition = transition;
			el.style.transform = `translate3d(0,${to}px,0)`;
		}
		if (!indicator) return;
		const p = Math.min(1, y / THRESHOLD_PX);
		indicator.style.transition = transition;
		indicator.style.transform = `translate3d(0,${Math.max(0, (y - INDICATOR_PX) / 2)}px,0)`;
		if (state === 'pulling') {
			indicator.dataset.state = y >= THRESHOLD_PX ? 'armed' : 'pulling';
			indicator.style.opacity = String(p);
			indicator.style.setProperty('--pull-angle', `${p * 180}deg`);
		}
	}

	function reset() {
		for (const el of [node, header, indicator]) el?.removeAttribute('style');
		if (indicator) indicator.dataset.state = 'idle';
		state = 'idle';
	}

	function settle() {
		state = 'idle';
		move(0, `transform ${SPRING}`);
		if (indicator) indicator.style.opacity = '0';
		timer = setTimeout(reset, DUR_SLOW);
	}

	function onstart(e: TouchEvent) {
		if (e.touches.length !== 1 || state !== 'idle' || scrollY > 0) return;
		if (!document.querySelector('[data-tab-link][aria-current="page"]')) return;
		if (document.querySelector('[role="dialog"], [data-vaul-drawer]')) return;
		if ((e.target as Element).closest('input, textarea, select, [role="slider"]')) return;
		clearTimeout(timer);
		reset();
		({ clientX: startX, clientY: startY } = e.touches[0]);
		state = 'pending';
	}

	function onmove(e: TouchEvent) {
		if (state !== 'pending' && state !== 'pulling') return;
		const t = e.touches[0];
		const mx = t.clientX - startX;
		const my = t.clientY - startY;
		if (state === 'pending') {
			// Scrolling the content or a sideways drag: not ours.
			if (my <= 0 || scrollY > 0) return void (state = 'idle');
			e.preventDefault();
			if (Math.hypot(mx, my) < LOCK_PX) return;
			if (my < Math.abs(mx) * 1.5) return void (state = 'idle');
			state = 'pulling';
			header = node.querySelector(':scope > header');
			indicator = document.querySelector('[data-pull-indicator]');
			if (indicator) indicator.style.top = `${header?.getBoundingClientRect().bottom ?? 0}px`;
		}
		e.preventDefault();
		dy = rubber(Math.max(0, my), innerHeight);
		move(dy, 'none');
	}

	async function onend() {
		if (state === 'pending') state = 'idle';
		if (state !== 'pulling') return;
		if (dy < THRESHOLD_PX) return settle();
		state = 'refreshing';
		const status = document.querySelector('[data-pull-status]');
		if (indicator) {
			indicator.dataset.state = 'refreshing';
			indicator.style.opacity = '1';
		}
		move(HOLD_PX, `transform ${SPRING}`);
		if (status) status.textContent = es.ui.refreshing;
		const started = performance.now();
		let ok = true;
		await refreshAll().catch((err) => {
			ok = false;
			console.error('pull-to-refresh failed', err);
			toast.error(es.ui.refreshFailed);
		});
		const left = MIN_SPIN_MS - (performance.now() - started);
		if (left > 0) await new Promise((r) => setTimeout(r, left));
		if (status) status.textContent = ok ? es.ui.refreshed : '';
		settle();
	}

	const oncancel = () => (state === 'pulling' ? settle() : void (state = 'idle'));

	const root = document.documentElement.style;
	const prevOverscroll = root.overscrollBehaviorY;
	root.overscrollBehaviorY = 'none';
	node.addEventListener('touchstart', onstart, { passive: true });
	// Not passive: at the top, a downward move must not start iOS's own bounce.
	node.addEventListener('touchmove', onmove, { passive: false });
	node.addEventListener('touchend', onend, { passive: true });
	node.addEventListener('touchcancel', oncancel, { passive: true });

	return {
		destroy() {
			root.overscrollBehaviorY = prevOverscroll;
			node.removeEventListener('touchstart', onstart);
			node.removeEventListener('touchmove', onmove);
			node.removeEventListener('touchend', onend);
			node.removeEventListener('touchcancel', oncancel);
			clearTimeout(timer);
			reset();
		}
	};
}
