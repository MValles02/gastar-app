// Shared by the app and the Node scripts (plain JS, no imports): every table that holds a user's data.

/**
 * Parents first (insert order; delete in reverse). `scope`: the column holding the user id, or
 * `[column, parent]` for a row reached through its parent's id. `synced: false` = never copied to dev
 * (connections and sync state hold tokens and cursors).
 * @type {{ table: string; scope: string | [string, string]; synced?: false }[]}
 */
export const USER_TABLES = [
	{ table: 'financial_accounts', scope: 'owner_id' },
	{ table: 'categories', scope: 'user_id' },
	{ table: 'recurring_movements', scope: 'user_id' },
	{ table: 'movements', scope: 'user_id' },
	{ table: 'spending_plans', scope: 'user_id' },
	{ table: 'plan_category_limits', scope: ['plan_id', 'spending_plans'] },
	{ table: 'import_rules', scope: 'user_id' },
	{ table: 'import_items', scope: 'user_id' },
	{ table: 'card_statements', scope: 'user_id' },
	{ table: 'import_cards', scope: 'user_id' },
	{ table: 'card_alerts', scope: 'user_id' },
	{ table: 'import_settings', scope: 'user_id' },
	{ table: 'mp_sync_state', scope: ['account_id', 'financial_accounts'], synced: false },
	{ table: 'mp_connections', scope: 'user_id', synced: false },
	{ table: 'gmail_connections', scope: 'user_id', synced: false },
	{ table: 'galicia_connections', scope: 'user_id', synced: false }
];

/** @param {string} n */
const q = (n) => '"' + String(n).replace(/"/g, '""') + '"';
/** @param {string} table */
const entry = (table) => {
	const e = USER_TABLES.find((t) => t.table === table);
	if (!e) throw new Error(`not a user table: ${table}`);
	return e;
};

/**
 * SQL condition: the rows of `table` that belong to the user whose id is the parameter `param` ('$1').
 * @param {string} table
 * @param {string} param
 * @returns {string}
 */
export function scopeWhere(table, param) {
	const { scope } = entry(table);
	if (typeof scope === 'string') return `${q(scope)} = ${param}`;
	const [column, parent] = scope;
	return `${q(column)} in (select id from ${q(parent)} where ${scopeWhere(parent, param)})`;
}

/**
 * Deletes the user's rows of `tables` (default: all) in FK-safe order; `user: true` then deletes the
 * user too (sessions and credential accounts cascade; reset-password tokens store the id in `value`).
 * `run(sql, [userId])` executes one statement in the caller's transaction.
 * @param {(sql: string, params: string[]) => Promise<unknown>} run
 * @param {string} userId
 * @param {{ tables?: string[]; user?: boolean }} [opts]
 */
export async function deleteUserData(run, userId, { tables, user = false } = {}) {
	for (const { table } of [...USER_TABLES].reverse()) {
		if (tables && !tables.includes(table)) continue;
		await run(`delete from ${q(table)} where ${scopeWhere(table, '$1')}`, [userId]);
	}
	if (!user) return;
	await run('delete from verification where value = $1', [userId]);
	await run('delete from "user" where id = $1', [userId]);
}
