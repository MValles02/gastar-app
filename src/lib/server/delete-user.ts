import { sql } from 'drizzle-orm';
import { deleteUserData } from '#lib/shared/user-data.js';
import { db, type DbExecutor } from './db';
import { revokeImportGrants } from './imports/automatic';

/** Runs the shared `deleteUserData` (also used by the scripts) on a drizzle executor. */
export const deleteUserRows = (
	executor: DbExecutor,
	userId: string,
	opts?: Parameters<typeof deleteUserData>[2]
) =>
	deleteUserData(
		(text: string, [id]: string[]) =>
			executor.execute(sql.join(text.split('$1').map(sql.raw), sql`${id}`)),
		userId,
		opts
	);

/** Hard-deletes a user and everything they own in one transaction. Irreversible. */
export async function deleteUserAndData(userId: string): Promise<void> {
	// Best effort and outside the transaction: a slow or failing Google must not block the deletion.
	await revokeImportGrants(userId);
	await db.transaction((tx) => deleteUserRows(tx, userId, { user: true }));
}
