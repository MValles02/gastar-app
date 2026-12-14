<script lang="ts">
	import type { Snippet } from 'svelte';
	import CircleButton from '#lib/components/base/CircleButton.svelte';
	import Glyph from '#lib/components/base/Glyph.svelte';
	import type { IconName } from '#lib/components/Icon.svelte';
	import Wordmark from '#lib/components/Wordmark.svelte';
	import { es } from '#lib/copy/es.ts';

	// Shared layout of the signed-out pages: one centred column on the page background, a round back
	// button at the top left and the content centred vertically. With a title the header is an
	// optional icon circle, the title and a muted line; without one the wordmark is the page heading
	// (Ingresar / Crear cuenta). `back` is a resolved href.
	let {
		children,
		back,
		title,
		description,
		icon
	}: {
		children: Snippet;
		back?: string;
		title?: string;
		description?: Snippet | string;
		icon?: IconName;
	} = $props();
</script>

<main class="page">
	{#if back}
		<div class="top">
			<CircleButton icon="chevron-left" tone="ghost" href={back} label={es.ui.back} />
		</div>
	{/if}

	<div class="block">
		{#if title}
			<header>
				{#if icon}
					<Glyph {icon} tone="neutral" size="hero" />
				{/if}
				<h1>{title}</h1>
				{#if typeof description === 'string'}
					<p>{description}</p>
				{:else if description}
					<p>{@render description()}</p>
				{/if}
			</header>
		{:else}
			<h1 class="brand"><Wordmark /></h1>
		{/if}

		<div class="content">
			{@render children()}
		</div>
	</div>
</main>

<style>
	.page {
		box-sizing: border-box;
		min-height: 100vh;
		min-height: 100dvh;
		width: 100%;
		max-width: var(--container-auth);
		margin-inline: auto;
		display: flex;
		flex-direction: column;
		padding: max(var(--space-5), env(safe-area-inset-top))
			max(var(--space-5), env(safe-area-inset-right))
			max(var(--space-5), env(safe-area-inset-bottom))
			max(var(--space-5), env(safe-area-inset-left));
	}

	.top {
		display: flex;
	}

	.block {
		flex: 1;
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: var(--space-6);
		padding-block: var(--space-5);
	}

	.content {
		display: flex;
		flex-direction: column;
		gap: var(--space-4);
	}

	header {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--space-3);
		text-align: center;
	}

	.brand {
		display: flex;
		justify-content: center;
		margin: 0;
	}

	h1 {
		margin: 0;
		font-size: var(--text-title);
		font-weight: 700;
		line-height: 1.15;
		text-wrap: balance;
	}

	p {
		margin: 0;
		font-size: var(--text-base);
		line-height: 1.5;
		color: var(--color-muted-foreground);
		overflow-wrap: anywhere;
	}

	p :global(b) {
		font-weight: 600;
		color: var(--color-foreground);
	}
</style>
