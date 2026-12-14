import { es } from './copy/es';
import { isWholeFor, parseAmount, type Currency } from './money';

/**
 * The plan setup wizard's steps in order: step N (`/plan/setup?step=N`) is entry N - 1; its question
 * is `es.plan.setup.questions[N - 1]`.
 */
export const WIZARD_STEPS = ['income', 'bills', 'savings', 'limits', 'summary'] as const;

/** A wizard step number, 1 to `WIZARD_STEPS.length` (a partial tuple's lengths, minus 0). */
export type WizardStep = Exclude<Partial<typeof WIZARD_STEPS>['length'], 0>;

export type WizardStepName = (typeof WIZARD_STEPS)[number];

export const wizardStep = (name: WizardStepName) => (WIZARD_STEPS.indexOf(name) + 1) as WizardStep;

/** The wizard step in a `?step=` value: a step number written as is, else null. */
export function parseStep(raw: string | null): WizardStep | null {
	const i = WIZARD_STEPS.findIndex((_, i) => String(i + 1) === raw);
	return i < 0 ? null : ((i + 1) as WizardStep);
}

export const setupStepHref = (n: number) => `/plan/setup?step=${n}`;

/** A category limit typed by the user: a positive amount, whole in ARS. */
export function parseLimitAmount(
	raw: string,
	currency: Currency
): { cents: number } | { message: string } {
	const cents = parseAmount(raw);
	if (cents === null || cents <= 0) return { message: es.plan.errors.limit };
	if (!isWholeFor(cents, currency)) return { message: es.common.amount.arsWhole };
	return { cents };
}
