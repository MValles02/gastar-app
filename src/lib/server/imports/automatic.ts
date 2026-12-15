import { dayStart, localDay } from '#lib/dates.ts';
import { es } from '#lib/copy/es.ts';
import type { SyncPhase } from '#lib/imports.ts';
import { MAX_BACKFILL_DAYS } from '#lib/server/constants.ts';
import { gmailConnection, gmailOauthEnabled } from './gmail/oauth';
import { acquireGmailSync, gmailErrorLabel } from './gmail/sync';
import { mpErrorLabel } from './mercado-pago/client';
import { mpConnection, mpOauthEnabled } from './mercado-pago/oauth';
import { acquireMpSync, getSyncState } from './mercado-pago/sync';
import { earliestImportDay, getImportFromDay, setImportFrom } from './settings';
import { leaseActive } from './sync-kit';

// The automatic import sources (Mercado Pago, Gmail alerts) as routes, hooks and account deletion see
// them: their status, a manual sync, and the shared "Importar desde" date.

export type SourceStatus = {
	/** Mercado Pago is 'linked' once it has a receiving account; null when not linked. */
	state: 'linked' | 'reconnect' | null;
	/** A sync holds the lease. */
	running: boolean;
	lastRunAt: Date | null;
	/** Why the last sync failed, for "No se pudo sincronizar (…)"; null when it did not. */
	errorLabel: string | null;
};

/** 'reconnect' wins over the source's own notion of linked. */
const sourceState = (
	needsReconnect: boolean | undefined,
	linked: boolean
): SourceStatus['state'] => (needsReconnect ? 'reconnect' : linked ? 'linked' : null);

type MpStatus = SourceStatus & {
	/** The account the connection feeds, also while a reconnect is pending. */
	accountId: string | null;
	/** The inbox progress of the current or last run; `phase` only while running. */
	progress: { phase: SyncPhase | null; newItems: number | null; autoApproved: number | null };
};

/** Whether any automatic source is configured on this server. */
export const automaticEnabled = () => mpOauthEnabled() || gmailOauthEnabled();

async function mpStatus(userId: string): Promise<MpStatus> {
	const conn = await mpConnection(userId);
	const accountId = conn?.accountId ?? null;
	const sync = accountId ? await getSyncState(userId, accountId) : null;
	const running = leaseActive(sync?.runningSince);
	return {
		state: sourceState(conn?.needsReconnect, Boolean(accountId)),
		running,
		lastRunAt: sync?.lastRunAt ?? null,
		errorLabel: sync?.lastError ? mpErrorLabel(sync.lastError) : null,
		accountId,
		progress: {
			// 'payments' (also before the first step is recorded) or 'report'.
			phase: running ? (sync?.phase === 'report' ? 'report' : 'payments') : null,
			newItems: sync?.newItems ?? null,
			autoApproved: sync?.autoApproved ?? null
		}
	};
}

async function gmailStatus(userId: string): Promise<SourceStatus> {
	const conn = await gmailConnection(userId);
	return {
		state: sourceState(conn?.needsReconnect, Boolean(conn)),
		running: leaseActive(conn?.runningSince),
		lastRunAt: conn?.lastRunAt ?? null,
		errorLabel: conn?.lastErrorCode ? gmailErrorLabel(conn.lastErrorCode) : null
	};
}

/** Each automatic source of the user; null for one that is not configured on this server. */
export async function sourceStatus(
	userId: string
): Promise<{ mp: MpStatus | null; gmail: SourceStatus | null }> {
	const [mp, gmail] = await Promise.all([
		mpOauthEnabled() ? mpStatus(userId) : null,
		gmailOauthEnabled() ? gmailStatus(userId) : null
	]);
	return { mp, gmail };
}

/**
 * "Sincronizar": Gmail runs to the end, Mercado Pago goes on in the background while the inbox polls it.
 * False when neither source can sync (Gmail not linked or reconnecting, Mercado Pago without an account).
 */
export async function syncNow(userId: string): Promise<boolean> {
	const { mp, gmail } = await sourceStatus(userId);
	const gmailOn = gmail?.state === 'linked';
	const mpOn = !!mp?.accountId;
	if (!gmailOn && !mpOn) return false;
	if (gmailOn) await (await acquireGmailSync(userId))?.run();
	if (mpOn) void (await acquireMpSync(userId, { report: true }))?.run();
	return true;
}

/**
 * Sets the "Importar desde" day of every automatic source. Moving it earlier fetches the gap: both leases are
 * taken first (a busy one cancels the change), the date is stored, then the syncs run in the background.
 * Same or later only trims what is already here, which waits for any running sync.
 */
export async function changeImportFrom(
	userId: string,
	ymd: string
): Promise<{ ok: true } | { status: 400 | 409; error: string }> {
	const from = dayStart(ymd);
	if (!from || ymd > localDay(new Date())) return { status: 400, error: es.imports.sync.badDate };
	if (ymd < earliestImportDay()) {
		return {
			status: 400,
			error: es.imports.sync.maxBackfill(Math.round((MAX_BACKFILL_DAYS * 12) / 365))
		};
	}
	const { mp, gmail } = await sourceStatus(userId);
	if (mp?.state === 'reconnect') return { status: 400, error: es.imports.sync.reconnectMp };
	if (gmail?.state === 'reconnect') return { status: 400, error: es.imports.sync.reconnectGmail };
	// Mercado Pago without a receiving account has nothing to fetch or trim: skipped.
	const mpAccount = mp?.accountId;

	if (ymd < (await getImportFromDay(userId))) {
		// undefined: the source has nothing to fetch; null: its lease is held.
		const leases = [
			gmail?.state === 'linked' ? await acquireGmailSync(userId) : undefined,
			mpAccount ? await acquireMpSync(userId, { from, report: true }) : undefined
		];
		const releaseAll = () => Promise.all(leases.map((l) => l?.release()));
		if (leases.includes(null)) {
			await releaseAll();
			return { status: 409, error: es.imports.sync.busy };
		}
		// Before the runs, so the Gmail conversion's floor does not drop the backfilled alerts.
		try {
			await setImportFrom(userId, from);
		} catch (error) {
			await releaseAll();
			throw error;
		}
		// They run on in the background and release their leases when they end.
		for (const l of leases) void l?.run();
		return { ok: true };
	}
	// Trimming while a run holds a lease would let it re-insert what was just deleted.
	const now = await sourceStatus(userId);
	if (now.mp?.running || now.gmail?.running) return { status: 409, error: es.imports.sync.busy };
	await setImportFrom(userId, from);
	return { ok: true };
}
