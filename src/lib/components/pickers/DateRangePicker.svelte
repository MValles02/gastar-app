<script lang="ts">
	import { APP_TZ } from '#lib/shared/runtime.js';
	import { endOfMonth, endOfYear, startOfMonth, today } from '@internationalized/date';
	import Button from '#lib/components/base/Button.svelte';
	import { Calendar } from '#lib/components/ui/calendar/index.js';
	import { MIN_DAY, thisMonth, toCalendarDate } from '#lib/dates.ts';
	import { shortDay } from '#lib/locale.ts';
	import { hydrated } from '#lib/hydrated.svelte.ts';
	import { es } from '#lib/copy/es.ts';
	import OptionList from './OptionList.svelte';
	import Picker, { type Pick } from './Picker.svelte';

	let {
		from = $bindable(''),
		to = $bindable('')
	}: {
		/** `YYYY-MM-DD`, or '' when empty. */
		from?: string;
		/** `YYYY-MM-DD`, or '' when empty. */
		to?: string;
	} = $props();

	const mounted = hydrated();
	let open = $state(false);
	let custom = $state(false);
	let hidden: HTMLInputElement | null = $state(null);
	const labelId = $props.id();

	const presets = [
		{
			label: es.ui.dateRange.thisMonth,
			range: thisMonth
		},
		{
			label: es.ui.dateRange.lastMonth,
			range: () => {
				const prev = startOfMonth(today(APP_TZ)).subtract({ months: 1 });
				return [prev, endOfMonth(prev)];
			}
		},
		{
			label: es.ui.dateRange.last30,
			range: () => {
				const t = today(APP_TZ);
				return [t.subtract({ days: 29 }), t];
			}
		}
	];
	const range = $derived({ start: toCalendarDate(from), end: toCalendarDate(to) });
	// A range that equals a preset reads as the preset ("Este mes").
	const presetLabel = $derived(
		from && to
			? presets.find((p) => {
					const [s, e] = p.range();
					return s.toString() === from && e.toString() === to;
				})?.label
			: undefined
	);
	const now = new Date();
	const formatDay = (ymd: string) => shortDay(ymd, now);
	const summary = $derived(
		presetLabel
			? presetLabel
			: from && to
				? from === to
					? formatDay(from)
					: es.ui.dateRange.range(formatDay(from), formatDay(to))
				: from
					? es.ui.dateRange.since(formatDay(from))
					: to
						? es.ui.dateRange.until(formatDay(to))
						: ''
	);

	const apply = (pick: Pick, f: string, t: string) =>
		pick(() => {
			from = f;
			to = t;
		});
</script>

{#snippet body(pick: Pick)}
	{#if custom}
		<!-- From the earliest day a movement can have to the end of this year (the year select's range). -->
		<Calendar
			range
			value={range}
			minValue={toCalendarDate(MIN_DAY)}
			maxValue={endOfYear(today(APP_TZ))}
			onValueChange={(v) => v.start && v.end && apply(pick, v.start.toString(), v.end.toString())}
		/>
		<Button variant="ghost" class="mt-3 h-11 w-full" onclick={() => (custom = false)}>
			{es.ui.dateRange.back}
		</Button>
	{:else}
		<OptionList
			items={[...presets, { label: es.ui.dateRange.custom, range: null }]}
			key={(p) => p.label}
			title={(p) => p.label}
			on={(p) => (p.range ? presetLabel === p.label : !!summary && !presetLabel)}
			onpick={(p) => {
				if (!p.range) return (custom = true);
				const [s, e] = p.range();
				apply(pick, s.toString(), e.toString());
			}}
			chevron={(p) => !p.range}
		/>
	{/if}
	{#if from || to}
		<Button variant="outline" class="mt-3 h-11 w-full" onclick={() => apply(pick, '', '')}>
			{es.ui.dateRange.clear}
		</Button>
	{/if}
{/snippet}

{#if mounted.current}
	<div class="flex flex-col">
		<Picker
			{labelId}
			label={es.ui.dateRange.label}
			value={summary || es.ui.dateRange.all}
			placeholder={!summary}
			changeFrom={hidden}
			onopen={() => (custom = false)}
			children={body}
			bind:open
		/>
		<!-- The Drawer is portaled out of the form, so the values submit through these inputs. -->
		<input type="hidden" name="from" value={from} disabled={!from} bind:this={hidden} />
		<input type="hidden" name="to" value={to} disabled={!to} />
	</div>
{:else}
	<fieldset class="m-0 flex flex-col gap-2 border-0 p-4">
		<legend class="font-size-sm text-muted-foreground">{es.ui.dateRange.label}</legend>
		<label>{es.ui.dateRange.from} <input type="date" name="from" bind:value={from} /></label>
		<label>{es.ui.dateRange.to} <input type="date" name="to" bind:value={to} /></label>
	</fieldset>
{/if}
