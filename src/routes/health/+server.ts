import { sql } from 'drizzle-orm';
import { db } from '#lib/server/db/index.ts';
import * as env from '$app/env/private';

export async function GET() {
	const headers = { 'Cache-Control': 'no-store' };
	try {
		await db.execute(sql`select 1`);
		return Response.json({ status: 'ok', sha: env.GIT_SHA ?? null }, { headers });
	} catch {
		return Response.json({ status: 'error' }, { status: 503, headers });
	}
}
