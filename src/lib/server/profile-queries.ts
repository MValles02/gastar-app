import { and, isNull } from 'drizzle-orm';
import { db } from './db';
import { canAccessAccount, canAccessOwn } from './access';
import { activeCategory } from './categories/queries';
import { categories, financialAccounts } from './db/schema';

export async function profileCounts(userId: string) {
	const [accounts, cats] = await Promise.all([
		db.$count(
			financialAccounts,
			and(canAccessAccount(userId), isNull(financialAccounts.archivedAt))
		),
		db.$count(categories, and(canAccessOwn(userId, categories), activeCategory))
	]);
	return { accounts, categories: cats };
}
