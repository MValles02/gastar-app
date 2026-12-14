<script lang="ts">
	import { resolve } from '$app/paths';
	import { es } from '#lib/copy/es.ts';

	let { current }: { current: 'login' | 'signup' } = $props();

	const tabs = [
		{ key: 'login', href: resolve('login'), label: es.auth.tabs.login },
		{ key: 'signup', href: resolve('signup'), label: es.auth.tabs.signup }
	] as const;
</script>

<!-- Same look as the base Segmented switch: a muted pill track, the current link a raised chip. -->
<nav aria-label={es.auth.tabs.label} class="flex w-full gap-0.5 rounded-full bg-muted p-1">
	{#each tabs as tab (tab.key)}
		<a
			class="flex min-h-control flex-1 items-center justify-center rounded-full px-1 text-center text-sm leading-none font-medium text-foreground no-underline focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current=page]:bg-background aria-[current=page]:shadow-card"
			href={tab.href}
			aria-current={current === tab.key ? 'page' : undefined}
		>
			{tab.label}
		</a>
	{/each}
</nav>
