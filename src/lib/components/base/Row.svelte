<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ClassValue, HTMLButtonAttributes } from 'svelte/elements';
	import FieldError from '#lib/components/base/FieldError.svelte';
	import Glyph, { type GlyphSpec } from '#lib/components/base/Glyph.svelte';
	import Status from '#lib/components/base/Status.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import type { StatusTone } from '#lib/plan.ts';

	/**
	 * One row of a `Group`. Line 1: title and trailing (the value); line 2: status and subtitle;
	 * footer: a full-width third line. Mode: a link (`href`), a submit button (`submit`), a button
	 * (`onclick`) or a plain block. `action`: the row's own controls at its right end; with `href` the
	 * title becomes the link, stretched over the row, so the controls can sit above it. `stacked`: the
	 * status alone on line 2 and the subtitle on line 3. `item={false}`: no own `<li>` (the row sits
	 * inside a caller's `<li>`); `class` then lands on the row itself. A row with `href` or `onclick`
	 * shows `›` on its own; `readonly` (muted value, no `›`) opts out. One trailing value per row.
	 * Other attributes (`data-*`, `aria-pressed`, `disabled`, `onkeydown`) land on the link or button.
	 */
	let {
		title,
		subtitle,
		status,
		glyph,
		lead: leadSnippet,
		trailing,
		readonly = false,
		chevron: showChevron,
		action,
		footer,
		stacked = false,
		dimmed = false,
		danger = false,
		href,
		onclick,
		submit = false,
		haspopup = false,
		labelFor,
		titleId,
		trailingId,
		labelledby,
		describedby,
		invalid = false,
		ref = $bindable(null),
		error,
		errorId,
		item = true,
		class: className = '',
		...rest
	}: Omit<HTMLButtonAttributes, 'title' | 'onclick' | 'class' | 'children'> & {
		title: string;
		subtitle?: string | Snippet;
		status?: { tone: StatusTone; label: string };
		glyph?: GlyphSpec;
		/** Custom leading mark (e.g. a source logo); replaces the glyph. */
		lead?: Snippet;
		trailing?: Snippet;
		/** A value shown for reading: muted, and no `›` even with `href`/`onclick`. */
		readonly?: boolean;
		/** Default: `!readonly && !!(href || onclick)`. Pass `chevron={false}` only for rows whose tap selects instead of navigating, e.g. picker options. */
		chevron?: boolean;
		action?: Snippet;
		footer?: Snippet;
		stacked?: boolean;
		dimmed?: boolean;
		/** Destructive action: the title and an icon glyph turn destructive. */
		danger?: boolean;
		/** Already resolved. */
		href?: string;
		/** With `href`: lets a caller open the target as a drawer (shallow route) on a plain click. */
		onclick?: (e: MouseEvent) => void;
		submit?: boolean;
		haspopup?: boolean;
		labelFor?: string;
		titleId?: string;
		trailingId?: string;
		labelledby?: string;
		describedby?: string;
		invalid?: boolean;
		ref?: HTMLElement | null;
		error?: string;
		errorId?: string;
		item?: boolean;
		class?: ClassValue;
	} = $props();

	const chevron = $derived(showChevron ?? (!readonly && !!(href || onclick)));
	const popup = $derived(haspopup ? 'dialog' : undefined);
	// Spread: the role-supports-aria check can't see these on the implicit link or button role.
	const aria = $derived({
		'aria-labelledby': labelledby,
		'aria-describedby': describedby,
		'aria-invalid': invalid ? ('true' as const) : undefined,
		...(rest as Record<string, unknown>)
	});

	const ROW =
		'relative flex w-full flex-wrap items-center gap-3 px-row-x py-row-y text-start font-size-base no-underline focus-visible:-outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50';
	// Interactive rows: long-press neither selects text nor opens the link callout.
	const TAP = 'cursor-pointer select-none callout-none active:bg-muted';
	const titleTone = $derived(
		danger ? 'text-destructive' : dimmed ? 'text-muted-foreground' : 'text-foreground'
	);
	const TITLE = 'block min-w-0 flex-1 truncate font-normal';
	const SECOND = 'flex min-w-0 font-size-sm text-muted-foreground';
	const lead = $derived(['inline-flex flex-none', dimmed && 'text-muted-foreground opacity-50']);
</script>

{#snippet sub()}
	<span class="min-w-0 flex-initial truncate">
		{#if typeof subtitle === 'string'}{subtitle}{:else if subtitle}{@render subtitle()}{/if}
	</span>
{/snippet}

{#snippet body()}
	{#if leadSnippet}
		<span class={lead}>{@render leadSnippet()}</span>
	{:else if glyph}
		<span class={lead}>
			<Glyph {...danger && glyph.icon ? { icon: glyph.icon, tone: 'expense' } : glyph} />
		</span>
	{/if}
	<span class="flex min-w-0 flex-1 flex-col gap-1">
		<span class="flex min-w-0 items-center gap-3">
			{#if href && action}<span
					class={[TITLE, danger ? 'text-destructive' : 'text-foreground']}
					id={titleId}
				>
					<!-- The title link covers the whole row; the row's own controls sit above it. -->
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- callers pass a resolved href --><a
						{href}
						{onclick}
						bind:this={ref}
						data-stretch
						class={[
							TAP,
							'no-underline after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-ring'
						]}
					>
						{title}
					</a>
				</span>{:else if labelFor}<label
					class={[TITLE, titleTone, 'font-size-base']}
					id={titleId}
					for={labelFor}
				>
					{title}
				</label>{:else}<span class={[TITLE, titleTone]} id={titleId}>
					{title}
				</span>{/if}
			{#if trailing}<span
					class={[
						'max-w-3/4 flex-none text-end tabular-nums',
						readonly ? 'font-normal' : 'font-medium',
						(readonly || dimmed) && 'text-muted-foreground',
						dimmed && '[&_.amount]:text-muted-foreground'
					]}
					id={trailingId}
				>
					{@render trailing()}
				</span>{/if}
		</span>
		{#if stacked}
			{#if status}<span class={SECOND}>
					<Status tone={status.tone} label={status.label} />
				</span>{/if}
			{#if subtitle}<span class={SECOND}>{@render sub()}</span>{/if}
		{:else if status || subtitle}
			<span class={[SECOND, 'items-center gap-2']}>
				{#if status}<Status tone={status.tone} label={status.label} />{/if}
				{#if subtitle}{@render sub()}{/if}
			</span>
		{/if}
	</span>
	{#if action}<span class="relative z-1 flex flex-none flex-col items-end gap-1">
			{@render action()}
		</span>{/if}
	{#if chevron}<span class="flex flex-none text-muted-foreground">
			<Icon name="chevron-right" size="sm" />
		</span>{/if}
	{#if footer}<span class="min-w-0 shrink-0 grow basis-full">{@render footer()}</span>{/if}
{/snippet}

{#snippet face()}
	{#if href && action}
		<div class={[ROW, 'has-[[data-stretch]:active]:bg-muted']}>{@render body()}</div>
	{:else if href}
		<!-- eslint-disable svelte/no-navigation-without-resolve -- callers pass a resolved href -->
		<a {href} {onclick} bind:this={ref} class={[ROW, TAP, !item && className]} {...aria}>
			{@render body()}
		</a>
		<!-- eslint-enable svelte/no-navigation-without-resolve -->
	{:else if submit}
		<button type="submit" bind:this={ref} class={[ROW, TAP, !item && className]} {...aria}>
			{@render body()}
		</button>
	{:else if onclick}
		<button
			type="button"
			{onclick}
			bind:this={ref}
			class={[ROW, TAP, !item && className]}
			aria-haspopup={popup}
			{...aria}
		>
			{@render body()}
		</button>
	{:else}
		<div class={[ROW, !item && className]}>{@render body()}</div>
	{/if}
	<FieldError message={error} id={errorId} inset />
{/snippet}

{#if item}
	<li role="listitem" class={['list-none', className]}>{@render face()}</li>
{:else}
	{@render face()}
{/if}
