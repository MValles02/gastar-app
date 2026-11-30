<script lang="ts">
	import { es } from '#lib/copy/es.ts';

	/** The state of an import source: a coloured dot and its label. */
	let { state }: { state: 'linked' | 'reconnect' | 'unlinked' | 'ready' | 'setup' } = $props();

	const TONE = {
		linked: 'income',
		ready: 'income',
		reconnect: 'expense',
		unlinked: 'muted',
		setup: 'muted'
	} as const;
</script>

<span class="source-status" data-tone={TONE[state]}
	><span class="state-dot" aria-hidden="true"></span>{es.profile.links.status[state]}</span
>

<style>
	.source-status {
		display: inline-flex;
		align-items: center;
		gap: var(--space-2);
		font-size: var(--font-size-sm);
		color: var(--tone);
	}

	.state-dot {
		flex: none;
		width: 0.5rem;
		height: 0.5rem;
		border-radius: var(--radius-pill);
		background: var(--tone);
	}
</style>
