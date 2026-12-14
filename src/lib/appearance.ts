import { es } from './copy/es';

/** Each key of a label catalogue with its label, in catalogue order. */
const entries = <K extends string>(labels: Record<K, string>) =>
	(Object.entries(labels) as [K, string][]).map(([key, label]) => ({ key, label }));

// Account and category glyphs and the swatches both reuse (es.appearance labels them).
export const ACCOUNT_ICONS = entries(es.appearance.accountIcons);

export const CATEGORY_ICONS = entries(es.appearance.categoryIcons);

export const SWATCHES = entries(es.appearance.swatches);

export type AccountIconKey = (typeof ACCOUNT_ICONS)[number]['key'];
export type CategoryIconKey = (typeof CATEGORY_ICONS)[number]['key'];
export type SwatchKey = (typeof SWATCHES)[number]['key'];

export const toIconKey = (s: string | null): AccountIconKey =>
	ACCOUNT_ICONS.some((i) => i.key === s) ? (s as AccountIconKey) : 'wallet';
/** Null when absent or not in CATEGORY_ICONS: callers keep the generic category fallback. */
export const toCategoryIconKey = (s: string | null): CategoryIconKey | null =>
	CATEGORY_ICONS.some((i) => i.key === s) ? (s as CategoryIconKey) : null;
export const toSwatchKey = (s: string | null): SwatchKey | null =>
	SWATCHES.some((w) => w.key === s) ? (s as SwatchKey) : null;

type Stored = { icon: string | null; color: string | null };

/** An account's icon and swatch as stored, mapped to known keys (unknown icon → 'wallet'). */
export const accountLook = (a: Stored) => ({
	icon: toIconKey(a.icon),
	color: toSwatchKey(a.color)
});

/** A category's icon and swatch as stored; an unknown icon falls back to `fallback` (the generic glyph by default). */
export function categoryLook(c: Stored): {
	icon: CategoryIconKey | 'categories';
	color: SwatchKey | null;
};
export function categoryLook(
	c: Stored,
	fallback: null
): { icon: CategoryIconKey | null; color: SwatchKey | null };
export function categoryLook(c: Stored, fallback: 'categories' | null = 'categories') {
	return { icon: toCategoryIconKey(c.icon) ?? fallback, color: toSwatchKey(c.color) };
}

/** What a component's `data-tone` can name: a money tone, a state tone or a swatch. */
export type Tone = 'income' | 'expense' | 'neutral' | 'muted' | 'warning' | 'primary' | SwatchKey;

/** A stored swatch as a tone; no (or unknown) colour falls back to primary (`var(--swatch-<key>)` in CSS). */
export const toneOf = (c: string | null | undefined): Tone => toSwatchKey(c ?? null) ?? 'primary';
