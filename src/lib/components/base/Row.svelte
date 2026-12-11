<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';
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
		lead,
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
		/** Destructive action: the title and the glyph use `--negative`. */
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
		class?: string;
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
</script>

{#snippet sub()}
	<span class="meta">
		{#if typeof subtitle === 'string'}{subtitle}{:else if subtitle}{@render subtitle()}{/if}
	</span>
{/snippet}

{#snippet body()}
	{#if lead}
		<span class="lead" class:dimmed class:danger>{@render lead()}</span>
	{:else if glyph}
		<span class="lead" class:dimmed class:danger><Glyph {...glyph} /></span>
	{/if}
	<span class="content">
		<span class="line">
			{#if href && action}<span class="title" class:danger id={titleId}>
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- callers pass a resolved href --><a
						{href}
						{onclick}
						bind:this={ref}
						class="stretch tap"
					>
						{title}
					</a>
				</span>{:else if labelFor}<label
					class="title"
					class:dimmed
					class:danger
					id={titleId}
					for={labelFor}
				>
					{title}
				</label>{:else}<span class="title" class:dimmed class:danger id={titleId}>
					{title}
				</span>{/if}
			{#if trailing}<span class="trailing" class:dimmed class:readonly id={trailingId}>
					{@render trailing()}
				</span>{/if}
		</span>
		{#if stacked}
			{#if status}<span class="second">
					<Status tone={status.tone} label={status.label} />
				</span>{/if}
			{#if subtitle}<span class="second">{@render sub()}</span>{/if}
		{:else if status || subtitle}
			<span class="second gap">
				{#if status}<Status tone={status.tone} label={status.label} />{/if}
				{#if subtitle}{@render sub()}{/if}
			</span>
		{/if}
	</span>
	{#if action}<span class="action">{@render action()}</span>{/if}
	{#if chevron}<span class="chevron"><Icon name="chevron-right" size="sm" /></span>{/if}
	{#if footer}<span class="footer">{@render footer()}</span>{/if}
{/snippet}

{#snippet face()}
	{#if href && action}
		<div class="row stretched">{@render body()}</div>
	{:else if href}
		<!-- eslint-disable svelte/no-navigation-without-resolve -- callers pass a resolved href -->
		<a {href} {onclick} bind:this={ref} class={['row tap', !item && className]} {...aria}>
			{@render body()}
		</a>
		<!-- eslint-enable svelte/no-navigation-without-resolve -->
	{:else if submit}
		<button type="submit" bind:this={ref} class={['row tap', !item && className]} {...aria}>
			{@render body()}
		</button>
	{:else if onclick}
		<button
			type="button"
			{onclick}
			bind:this={ref}
			class={['row tap', !item && className]}
			aria-haspopup={popup}
			{...aria}
		>
			{@render body()}
		</button>
	{:else}
		<div class={['row', !item && className]}>{@render body()}</div>
	{/if}
	<FieldError message={error} id={errorId} inset />
{/snippet}

{#if item}
	<li role="listitem" class={className}>{@render face()}</li>
{:else}
	{@render face()}
{/if}

<style>
	li {
		list-style: none;
	}

	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-3);
		position: relative;
		width: 100%;
		padding: var(--space-row-y) var(--space-row-x);
		border: 0;
		background: transparent;
		color: inherit;
		font: inherit;
		font-size: var(--font-size-base);
		text-align: start;
		text-decoration: none;
	}

	.row.stretched:has(.stretch:active) {
		background: var(--muted);
	}

	/* Interactive rows: long-press neither selects text nor opens the link callout. */
	.tap {
		cursor: pointer;
		-webkit-user-select: none;
		user-select: none;
		-webkit-touch-callout: none;
	}

	.tap:active {
		background: var(--muted);
	}

	.row:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.row:focus-visible {
		outline: 2px solid var(--ring);
		outline-offset: -2px;
	}

	.lead {
		display: inline-flex;
		flex: none;
	}

	.lead.dimmed {
		opacity: var(--opacity-dimmed);
	}

	.content {
		display: flex;
		flex: 1 1 0;
		flex-direction: column;
		min-width: 0;
		gap: var(--space-1);
	}

	.line {
		display: flex;
		align-items: center;
		gap: var(--space-3);
		min-width: 0;
	}

	.title {
		display: block;
		flex: 1;
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		color: var(--text);
		font-size: inherit;
		font-weight: 400;
	}

	.trailing {
		flex: none;
		max-width: 75%;
		text-align: end;
		font-weight: 500;
		font-variant-numeric: tabular-nums;
	}

	.trailing.readonly {
		color: var(--text-muted);
		font-weight: 400;
	}

	.trailing.dimmed :global(.amount) {
		color: var(--text-muted);
	}

	.dimmed {
		color: var(--text-muted);
	}

	.title.danger {
		color: var(--negative);
	}

	.lead.danger :global(.glyph[data-tone]) {
		--tone: var(--negative);
	}

	.second {
		display: flex;
		min-width: 0;
		font-size: var(--font-size-sm);
		color: var(--text-muted);
	}

	.second.gap {
		align-items: center;
		gap: var(--space-2);
	}

	.meta {
		flex: 0 1 auto;
		min-width: 0;
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}

	.action {
		position: relative;
		z-index: 1;
		display: flex;
		flex: none;
		flex-direction: column;
		align-items: flex-end;
		gap: var(--space-1);
	}

	.chevron {
		display: flex;
		flex: none;
		color: var(--text-muted);
	}

	.footer {
		flex: 1 0 100%;
		min-width: 0;
	}

	/* The title link covers the whole row; the row's own controls sit above it. */
	.stretch {
		color: inherit;
		text-decoration: none;
	}

	.stretch::after {
		content: '';
		position: absolute;
		inset: 0;
	}

	.stretch:focus-visible {
		outline: none;
	}

	.stretch:focus-visible::after {
		outline: 2px solid var(--ring);
		outline-offset: -2px;
	}
</style>
