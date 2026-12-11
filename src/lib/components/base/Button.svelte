<script lang="ts" module>
	import { type VariantProps, tv } from 'tailwind-variants';
	import { cn, type WithElementRef } from '#lib/utils.js';
	import type { HTMLAnchorAttributes, HTMLButtonAttributes } from 'svelte/elements';

	/** The app's one button: a 50px (h-12.5) pill. `class` is for layout only (width, margins). */
	export const buttonVariants = tv({
		base: "focus-visible:border-ring focus-visible:ring-ring/50 inline-flex h-12.5 shrink-0 items-center justify-center gap-1.5 rounded-full border border-transparent bg-clip-padding px-5 text-base font-semibold whitespace-nowrap transition duration-100 outline-none select-none focus-visible:ring-3 active:not-disabled:scale-97 disabled:pointer-events-none aria-disabled:pointer-events-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
		variants: {
			variant: {
				/** Solid primary. Disabled turns muted: a faded green is unreadable, above all in dark. */
				default:
					'bg-primary text-primary-foreground hover:bg-primary/85 disabled:bg-muted disabled:text-muted-foreground aria-disabled:bg-muted aria-disabled:text-muted-foreground',
				outline:
					'border-border text-foreground hover:bg-muted active:bg-muted aria-expanded:bg-muted disabled:opacity-50 aria-disabled:opacity-50',
				ghost: 'font-normal hover:bg-muted active:bg-muted disabled:opacity-50',
				/** Solid red: the confirm button of a delete alertdialog. */
				danger:
					'bg-destructive text-destructive-foreground hover:bg-destructive/90 focus-visible:ring-destructive/30 disabled:bg-muted disabled:text-muted-foreground'
			}
		},
		defaultVariants: {
			variant: 'default'
		}
	});

	export type ButtonVariant = VariantProps<typeof buttonVariants>['variant'];

	export type ButtonProps = WithElementRef<HTMLButtonAttributes> &
		WithElementRef<HTMLAnchorAttributes> & {
			variant?: ButtonVariant;
		};
</script>

<script lang="ts">
	let {
		class: className,
		variant = 'default',
		ref = $bindable(null),
		href = undefined,
		type = 'button',
		disabled,
		children,
		...restProps
	}: ButtonProps = $props();
</script>

{#if href}
	<!-- eslint-disable svelte/no-navigation-without-resolve -- callers pass an already resolved href -->
	<a
		bind:this={ref}
		data-slot="button"
		class={cn(buttonVariants({ variant }), className)}
		href={disabled ? undefined : href}
		aria-disabled={disabled}
		role={disabled ? 'link' : undefined}
		tabindex={disabled ? -1 : undefined}
		{...restProps}
	>
		{@render children?.()}
	</a>
	<!-- eslint-enable svelte/no-navigation-without-resolve -->
{:else}
	<button
		bind:this={ref}
		data-slot="button"
		class={cn(buttonVariants({ variant }), className)}
		{type}
		{disabled}
		{...restProps}
	>
		{@render children?.()}
	</button>
{/if}
