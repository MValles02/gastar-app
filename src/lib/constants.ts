/**
 * Client-safe business and timing numbers, one named place. Relative imports only (schema.ts and
 * the e2e specs import this file without the `#lib` alias). Server-only numbers live in
 * `server/constants.ts`.
 */
import { PASSWORD_MIN_LENGTH } from './shared/runtime.js';

/** Text-field limits, shared by server validation and the forms' maxlength/minlength attributes. */
export const NAME_MAX_LENGTH = 40;
export const DESCRIPTION_MAX_LENGTH = 60;
export const USER_NAME_MAX_LENGTH = 80;
export { PASSWORD_MIN_LENGTH };
export const PASSWORD_MAX_LENGTH = 128;

/** Savings percent is stored as percent x 100 (1000 = 10 %), at most 100 %. */
export const SAVINGS_PERCENT_MAX = 10000;
export const MAX_DAY_OF_MONTH = 31;

/** Link lifetimes in seconds (Better Auth takes seconds). The auth screens and emails state them, derived from these. */
export const RESET_PASSWORD_TOKEN_TTL_S = 3600;
export const VERIFY_EMAIL_TOKEN_TTL_S = 86400;

/** Seconds before the verification email can be sent again. */
export const RESEND_COOLDOWN_SECONDS = 60;

/** Mirrors Tailwind's `lg`: from here the side menu replaces the tab bar and sheets open from the right. */
export const DESKTOP_QUERY = '(width >= 64rem)';

/** Mirror `--dur-fast`, `--dur-base` and `--dur-slow` in app.css; DUR_REDUCED is the reduced-motion fade, JS only. */
export const DUR_FAST = 120;
export const DUR_BASE = 200;
export const DUR_SLOW = 280;
export const DUR_REDUCED = 100;

/** vaul's close animation (TRANSITIONS.DURATION = 0.5s, not exported); bits-ui returns focus to the trigger as the content unmounts, before this ends. */
export const DRAWER_CLOSE_MS = 500;
/** The sheet's lift above the iOS keyboard (WAAPI duration). */
export const SHEET_KEYBOARD_MS = 250;
/** A swipe longer than this on a form drawer with unsaved changes asks to discard them; a shorter one snaps back. */
export const SWIPE_ASK_PX = 48;
/** A navigation shows the progress bar only after this long. */
export const NAV_PROGRESS_DELAY_MS = 150;
/** The pull-to-refresh spinner shows at least this long. */
export const MIN_SPIN_MS = 400;
/** A history pop that never lands stops blocking further "up" navigations after this long. */
export const POP_TIMEOUT_MS = 1000;
