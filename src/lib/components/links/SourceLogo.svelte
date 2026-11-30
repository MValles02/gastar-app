<script lang="ts">
	import Glyph from '#lib/components/base/Glyph.svelte';

	/** The mark of an import source. Decorative: the name next to it says which one. */
	let { source, size = 'lead' }: { source: 'mp' | 'gmail' | 'galicia'; size?: 'lead' | 'hero' } =
		$props();

	const ICON = { mp: 'phone', gmail: 'mail', galicia: 'card' } as const;
</script>

<Glyph icon={ICON[source]} tone="neutral" {size} />
