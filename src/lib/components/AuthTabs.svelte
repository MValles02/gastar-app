<script lang="ts">
	import { resolve } from '$app/paths';
	import { es } from '#lib/copy/es.ts';

	let { current }: { current: 'login' | 'signup' } = $props();

	const tabs = [
		{ key: 'login', href: resolve('login'), label: es.auth.tabs.login },
		{ key: 'signup', href: resolve('signup'), label: es.auth.tabs.signup }
	] as const;
</script>

<nav aria-label={es.auth.tabs.label} class="tabs">
	{#each tabs as tab (tab.key)}
		<a href={tab.href} aria-current={current === tab.key ? 'page' : undefined}>{tab.label}</a>
	{/each}
</nav>

<!-- Same look as the base Segmented switch: a muted pill track, the current link a raised chip. -->
<style>
	.tabs {
		display: flex;
		width: 100%;
		gap: calc(var(--space-1) / 2);
		padding: var(--space-1);
		border-radius: var(--radius-pill);
		background: var(--color-muted);
	}

	a {
		display: flex;
		flex: 1;
		align-items: center;
		justify-content: center;
		min-height: var(--spacing-control);
		padding-inline: var(--space-1);
		border-radius: var(--radius-pill);
		color: var(--color-foreground);
		font-size: var(--text-sm);
		font-weight: 500;
		line-height: 1;
		text-align: center;
		text-decoration: none;
	}

	a[aria-current='page'] {
		background: var(--color-background);
		box-shadow: var(--shadow-card);
		color: var(--color-foreground);
	}

	a:focus-visible {
		box-shadow: 0 0 0 3px color-mix(in oklab, var(--color-ring) 50%, transparent);
	}
</style>
