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

<span class="inline-flex items-center gap-2 font-size-sm text-(--tone) tone-{TONE[state]}">
	<span class="size-2 flex-none rounded-full bg-(--tone)" aria-hidden="true"></span>{es.profile
		.links.status[state]}
</span>
