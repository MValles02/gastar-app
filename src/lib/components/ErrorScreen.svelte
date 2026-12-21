<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { es } from '#lib/copy/es.ts';
	import Button from '#lib/components/base/Button.svelte';
	import EmptyState from '#lib/components/base/EmptyState.svelte';
	import Header from '#lib/components/base/Header.svelte';

	/** What every error page shows: a title, one line of detail and the way back to Inicio. */
	const notFound = $derived(page.status === 404);
	const title = $derived(notFound ? es.ui.error.notFound : es.ui.error.failed);
	// Server error() calls use Spanish sentences ending in a period; SvelteKit's English defaults
	// ("Not Found", "Internal Error") have none, so they are never shown.
	const detail = $derived(/\.$/.test(page.error?.message ?? '') ? page.error?.message : null);
</script>

<svelte:head>
	<title>{es.ui.docTitle(title)}</title>
</svelte:head>

<Header {title} back={resolve('')} />

<EmptyState
	icon={notFound ? 'search' : 'alert'}
	text={detail ?? (notFound ? es.ui.error.notFoundText : es.ui.error.failedText)}
>
	{#snippet action()}
		<Button href={resolve('')}>{es.ui.error.home}</Button>
	{/snippet}
</EmptyState>
