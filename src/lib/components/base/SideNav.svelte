<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { es } from '#lib/copy/es.ts';
	import Icon from '#lib/components/Icon.svelte';
	import Wordmark from '#lib/components/Wordmark.svelte';
	import Button from '#lib/components/base/Button.svelte';
	import { MAIN_NAV, MORE_NAV, NEW_MOVEMENT_HREF, isActive } from '#lib/nav.ts';

	/** Desktop (lg and up) side menu in place of the tab bar: the main screens, then the ones phones reach from inside another. */
	const header = $derived(page.data.header);
	// Vinculaciones sits under /profile but has its own link above.
	const profileActive = $derived(isActive('/profile') && !isActive('/profile/vinculaciones'));
	const LINK =
		'flex min-h-control items-center gap-3 rounded-lg px-row-x text-muted-foreground no-underline hover:bg-muted aria-[current=page]:bg-muted aria-[current=page]:font-medium aria-[current=page]:text-primary';
	const AVATAR =
		'inline-flex size-control flex-none items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground';
</script>

{#snippet links(items: typeof MAIN_NAV)}
	<ul class="flex list-none flex-col gap-0.5 p-0">
		{#each items as item (item.href)}
			<li>
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved in #lib/nav.ts -->
				<a href={item.href} class={LINK} aria-current={isActive(item.path) ? 'page' : undefined}>
					<Icon name={item.icon} size="md" />{item.label}
				</a>
			</li>
		{/each}
	</ul>
{/snippet}

<nav
	aria-label={es.ui.mainNav}
	class="fixed inset-y-0 start-0 z-10 hidden w-sidebar flex-col gap-6 overflow-y-auto border-e border-border bg-card px-4 py-6 lg:flex"
>
	<a href={resolve('')} class="px-row-x no-underline"><Wordmark /></a>
	<Button href={NEW_MOVEMENT_HREF}><Icon name="plus" size="sm" />{es.ui.newMovement}</Button>
	{@render links(MAIN_NAV)}
	<div class="flex flex-col gap-1">
		<p class="px-row-x font-size-xs font-medium tracking-label text-muted-foreground uppercase">
			{es.ui.moreNav}
		</p>
		{@render links(MORE_NAV)}
	</div>
	{#if header}
		<a
			href={resolve('profile')}
			class="{LINK} mt-auto"
			aria-current={profileActive ? 'page' : undefined}
		>
			<span class={AVATAR} aria-hidden="true">{header.initials}</span>{es.ui.profile}
		</a>
	{/if}
</nav>
