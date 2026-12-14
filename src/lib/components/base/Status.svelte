<script lang="ts">
	import type { Tone } from '#lib/appearance.ts';
	import Icon, { type IconName } from '#lib/components/Icon.svelte';
	import type { StatusTone } from '#lib/plan.ts';

	/** A small state capsule: tinted by tone, with an icon for ok, warning and bad. */
	let { tone, label }: { tone: StatusTone; label: string } = $props();

	const toneOf: Record<StatusTone, Tone> = {
		ok: 'income',
		warning: 'warning',
		bad: 'expense',
		neutral: 'muted'
	};
	const icon: Record<StatusTone, IconName | null> = {
		ok: 'check',
		warning: 'clock',
		bad: 'alert',
		neutral: null
	};
</script>

<span
	class={[
		'inline-flex max-w-full items-center gap-1 rounded-full px-2 py-0.5 text-xs leading-tight font-semibold text-(--tone) [&_svg]:size-3 [&_svg]:flex-none',
		`tone-${toneOf[tone]}`,
		tone === 'neutral' ? 'bg-muted' : 'bg-(--tone)/14'
	]}
>
	{#if icon[tone]}<Icon name={icon[tone]} size="sm" />{/if}<span class="min-w-0 truncate">
		{label}
	</span>
</span>
