import { toast } from 'svelte-sonner';
import { deserialize, type ActionResult } from '$app/forms';
import { refreshAll } from '$app/navigation';
import { es } from '#lib/copy/es.ts';

/** Posts `fields` to a form action the way `use:enhance` does and returns the parsed result (an undo's request). */
export async function submitAction(
	path: string,
	fields: Record<string, string>
): Promise<ActionResult> {
	const body = new FormData();
	for (const [k, v] of Object.entries(fields)) body.set(k, v);
	const res = await fetch(path, {
		method: 'POST',
		body,
		headers: { 'x-sveltekit-action': 'true' }
	});
	return deserialize(await res.text());
}

/**
 * Success toast with a single "Deshacer" action: runs `undo`, then refreshes the loads (`refreshAll`, which keeps a shallow-route drawer open). A failed undo
 * shows an error toast; a successful one adds none, and a failed refresh after it is ignored.
 */
export function undoToast(message: string, undo: () => Promise<void>) {
	toast.success(message, {
		duration: 5000,
		action: {
			label: es.ui.undo,
			onClick: async () => {
				try {
					await undo();
				} catch {
					toast.error(es.ui.undoFailed);
					return;
				}
				// The undo went through: a failed refresh is not an undo failure; the next navigation reloads.
				await refreshAll().catch((e) => console.error('refreshAll after undo failed', e));
			}
		}
	});
}
