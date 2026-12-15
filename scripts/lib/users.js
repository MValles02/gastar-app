import { randomUUID } from 'node:crypto';
import { deleteUserData } from '../../src/lib/shared/user-data.js';

/**
 * Inserts a verified user that signs in with email + password (a Better Auth credential account).
 * @typedef {{ id?: string; name: string; email: string; passwordHash: string }} PasswordUser
 * @param {import('postgres').Sql} tx
 * @param {PasswordUser} user
 */
export async function insertPasswordUser(tx, { id = randomUUID(), name, email, passwordHash }) {
	await tx`
		insert into "user" (id, name, email, email_verified, created_at, updated_at)
		values (${id}, ${name}, ${email}, true, now(), now())
	`;
	await tx`
		insert into "account" (id, account_id, provider_id, user_id, password, created_at, updated_at)
		values (${randomUUID()}, ${id}, 'credential', ${id}, ${passwordHash}, now(), now())
	`;
	return id;
}

/**
 * Deletes the user with this email (and all their data), then inserts a fresh one; returns its id.
 * @param {import('postgres').Sql} tx
 * @param {PasswordUser} user
 */
export async function replacePasswordUser(tx, user) {
	const [old] = await tx`select id from "user" where email = ${user.email}`;
	if (old) await deleteUserData((s, p) => tx.unsafe(s, p), old.id, { user: true });
	return insertPasswordUser(tx, user);
}
