<script lang="ts">
	import { formError } from '#lib/form.ts';
	import { toast } from 'svelte-sonner';
	import { enhance } from '$app/forms';
	import CircleButton from '#lib/components/base/CircleButton.svelte';
	import type { IconName } from '#lib/components/Icon.svelte';

	/** A round button that posts one item's id to `action` and answers with a toast. */
	let {
		id,
		action,
		label,
		icon,
		done,
		failed
	}: {
		id: string;
		action: string;
		label: string;
		icon: IconName;
		/** The success toast. */
		done: string;
		/** The error toast when the action gives no message of its own. */
		failed: string;
	} = $props();
</script>

<form
	method="POST"
	action="?/{action}"
	use:enhance={() =>
		async ({ result, update }) => {
			if (result.type === 'success') toast.success(done);
			else toast.error((result.type === 'failure' && formError(result.data)) || failed);
			await update();
		}}
>
	<input type="hidden" name="id" value={id} />
	<CircleButton type="submit" {icon} {label} />
</form>
