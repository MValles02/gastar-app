import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';
import { ADVISORY_LOCK_ID } from '../src/lib/shared/runtime.js';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
	console.error('DATABASE_URL is not set');
	process.exit(1);
}

const client = postgres(databaseUrl, { max: 1 });

// Session advisory lock: start-first deploys may run two migrators at once.
try {
	await client`SELECT pg_advisory_lock(${ADVISORY_LOCK_ID}::bigint)`;
	await migrate(drizzle(client), { migrationsFolder: './drizzle' });
	console.log('Migrations applied successfully');
} catch (err) {
	console.error('Migration failed:', err);
	process.exitCode = 1;
} finally {
	await client`SELECT pg_advisory_unlock(${ADVISORY_LOCK_ID}::bigint)`.catch(() => {});
	await client.end();
}
