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
	<p class="field-error" class:inset class:center {id} role="alert" in:appear>
		<Icon name="alert" size="sm" />{message}
	</p>
{/if}

<style>
	.field-error {
		display: flex;
		align-items: flex-start;
		gap: var(--space-2);
		margin: 0;
		color: var(--negative);
		font-size: var(--font-size-sm);
		text-align: start;
	}

	.field-error > :global(svg) {
		flex: none;
		margin-top: 0.0625rem;
	}

	.inset {
		padding: 0 var(--space-row-x) var(--space-3);
	}

	.center {
		justify-content: center;
	}
</style>
