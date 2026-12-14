<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { appear } from '#lib/motion.ts';

	/**
	 * The one error line, for a field or a whole form: an alert icon and the message in `--negative`,
	 * announced when it appears. Renders nothing without a `message`. `inset`: inside a card row (row padding).
	 */
	let {
		message,
		id,
		inset = false,
		center = false
	}: {
		message?: string | null;
		id?: string;
		inset?: boolean;
		/** Under a centred control (the amount capsule). */
		center?: boolean;
	} = $props();
</script>

{#if message}
	<p
		class={[
			'flex items-start gap-2 text-start font-size-sm text-destructive [&>svg]:mt-px [&>svg]:flex-none',
			inset && 'px-row-x pb-3',
			center && 'justify-center'
		]}
		{id}
		role="alert"
		in:appear
	>
		<Icon name="alert" size="sm" />{message}
	</p>
{/if}
