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
	const P =
		'text-base text-muted-foreground wrap-anywhere [&_b]:font-semibold [&_b]:text-foreground';
</script>

<main class="mx-auto flex min-h-dvh w-full max-w-auth flex-col p-safe-6">
	{#if back}
		<div class="flex">
			<CircleButton icon="chevron-left" tone="ghost" href={back} label={es.ui.back} />
		</div>
	{/if}

	<div class="flex flex-1 flex-col justify-center gap-8 py-6">
		{#if title}
			<header class="flex flex-col items-center gap-3 text-center">
				{#if icon}
					<Glyph {icon} tone="neutral" size="hero" />
				{/if}
				<h1 class="text-title font-bold text-balance">{title}</h1>
				{#if typeof description === 'string'}
					<p class={P}>{description}</p>
				{:else if description}
					<p class={P}>{@render description()}</p>
				{/if}
			</header>
		{:else}
			<h1 class="flex justify-center text-title font-bold text-balance"><Wordmark /></h1>
		{/if}

		<div class="flex flex-col gap-4">
			{@render children()}
		</div>
	</div>
</main>
