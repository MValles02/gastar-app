import { dayOfMonth, localDay } from '#lib/dates.ts';
import { createMovementWithRule } from '../recurring/queries';
import type { MovementRow } from './form';
import { createMovement } from './queries';

/**
 * Saves a new movement and its monthly rule when "Repetir todos los meses" is on, and returns the
 * movement's URL: the drawer reads the new id from it.
 */
export async function createNewMovement(userId: string, row: MovementRow, fd: FormData) {
	let movementId: string;
	const { type, categoryId } = row;
	if (fd.get('repeat') === 'on' && type !== 'transfer' && categoryId) {
		// The rule repeats on the movement's Buenos Aires day (clamped by recurringStatus in short months).
		({ movementId } = await createMovementWithRule(userId, row, {
			type,
			description: row.description,
			amount: row.amount,
			accountId: row.accountId,
			categoryId,
			dayOfMonth: dayOfMonth(localDay(row.occurredAt))
		}));
	} else {
		[{ id: movementId }] = await createMovement(userId, row);
	}
	return `/movements/${movementId}`;
}
