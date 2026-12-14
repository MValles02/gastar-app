<script lang="ts">
	import type { HTMLAnchorAttributes, HTMLButtonAttributes } from 'svelte/elements';
	import Icon, { type IconName } from '#lib/components/Icon.svelte';
	import { cn } from '#lib/utils.js';

	/**
	 * Round icon control (--size-control) with an accessible `label`, as a link (`href`) or a button.
	 * `badge` is a count pill at the top right and `dot` a small `--link` dot there (both hidden from
	 * assistive technology: put it in `label`). `size="sm"` is 1.75rem with a 44px hit area. `primary` is filled.
	 * A `disabled` one always renders a disabled `<button>`.
	 */
	let {
		icon,
		label,
		href,
		type = 'button',
		tone = 'surface',
		size = 'md',
		badge,
		dot = false,
		alert,
		disabled = false,
		class: klass,
		...rest
	}: (HTMLAnchorAttributes & HTMLButtonAttributes) & {
		icon: IconName;
		label: string;
		href?: string;
		type?: 'button' | 'submit';
		tone?: 'surface' | 'ghost' | 'primary';
		size?: 'md' | 'sm';
		badge?: string | number;
		dot?: boolean;
		/** Severity colour for the icon, badge and dot: `over` is `--negative`, `warn` is `--warning`. */
		alert?: 'over' | 'warn' | null;
		disabled?: boolean;
	} = $props();

	const TONE = {
		surface: 'border-border bg-card',
		ghost: 'border-border bg-transparent',
		primary: 'border-primary bg-primary'
	};
	// The icon colour: the tone's, or an alert's severity colour.
	const TEXT = {
		surface: 'text-foreground',
		ghost: 'text-foreground',
		primary: 'text-primary-foreground',
		over: 'text-destructive',
		warn: 'text-warning'
	};
	// `sm`: the ::after grows the hit area to the tap target.
	const SIZE = { md: 'size-control', sm: 'size-7 after:absolute after:-inset-2' };
	const MARK = { over: 'bg-destructive', warn: 'bg-warning' };
	const cls = $derived(
		cn(
			'relative inline-flex flex-none cursor-pointer items-center justify-center rounded-full border no-underline disabled:cursor-not-allowed disabled:opacity-40 motion-safe:transition-transform motion-safe:duration-(--dur-fast) motion-safe:ease-out motion-safe:active:not-disabled:scale-96',
			TONE[tone],
			TEXT[alert ?? tone],
			SIZE[size],
			klass
		)
	);
</script>

{#snippet content()}
	<Icon name={icon} size={size === 'sm' ? 'sm' : 'md'} />
	{#if badge !== undefined}<span
			class={[
				'absolute -top-1.5 -right-1.5 min-w-5 rounded-full px-1 text-center text-xs leading-5 font-semibold text-primary-foreground',
				alert ? MARK[alert] : 'bg-primary'
			]}
			aria-hidden="true"
		>
			{badge}
		</span>{/if}
	{#if dot}<span
			class={['absolute top-2 right-2 size-2 rounded-full', alert ? MARK[alert] : 'bg-link']}
			aria-hidden="true"
		></span>{/if}
{/snippet}

{#if disabled}
	<button {type} class={cls} aria-label={label} disabled aria-disabled="true" {...rest}>
		{@render content()}
	</button>
{:else if href}
	<!-- eslint-disable svelte/no-navigation-without-resolve -- callers pass a resolved href -->
	<a {href} class={cls} aria-label={label} {...rest}>
		{@render content()}
	</a>
	<!-- eslint-enable svelte/no-navigation-without-resolve -->
{:else}
	<button {type} class={cls} aria-label={label} {...rest}>
		{@render content()}
	</button>
{/if}
