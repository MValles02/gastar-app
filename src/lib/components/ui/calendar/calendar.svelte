<script lang="ts">
	import { Calendar as CalendarPrimitive, RangeCalendar as RangeCalendarPrimitive } from 'bits-ui';
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import { LOCALE } from '#lib/locale.ts';
	import { es } from '#lib/copy/es.ts';
	import { cn, type WithoutChildrenOrChild } from '#lib/utils.js';

	/** One month grid for both pickers: a single date, or a `range` (bits-ui RangeCalendar). */
	let {
		ref = $bindable(null),
		value = $bindable(),
		placeholder = $bindable(),
		class: className,
		weekdayFormat = 'short',
		weekStartsOn = 1,
		locale = LOCALE,
		range = false,
		captionLayout = 'dropdown',
		...restProps
	}: (
		| ({ range?: false } & WithoutChildrenOrChild<CalendarPrimitive.RootProps>)
		| ({ range: true } & WithoutChildrenOrChild<RangeCalendarPrimitive.RootProps>)
	) & {
		/** `label`: a plain "Noviembre 2026" heading between the arrows, and no days of other months. */
		captionLayout?: 'dropdown' | 'label';
	} = $props();

	// The two primitives share every part's API; the range one only adds selection-start/end.
	const P = $derived(
		(range ? RangeCalendarPrimitive : CalendarPrimitive) as typeof CalendarPrimitive
	);
	const plain = $derived(captionLayout === 'label');

	function monthName(d: { year: number; month: number }) {
		const m = new Intl.DateTimeFormat(LOCALE, { month: 'long', timeZone: 'UTC' }).format(
			new Date(Date.UTC(d.year, d.month - 1, 1))
		);
		return `${m[0].toUpperCase()}${m.slice(1)} ${d.year}`;
	}

	const nav =
		'inline-flex size-11 shrink-0 items-center justify-center rounded-lg hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 outline-none data-[disabled]:opacity-40';
	const select =
		'h-11 min-w-0 rounded-lg border border-input bg-background px-3 text-sm capitalize outline-none focus-visible:ring-3 focus-visible:ring-ring/50';
</script>

<P.Root
	bind:ref
	bind:value={value as never}
	bind:placeholder
	{weekdayFormat}
	{weekStartsOn}
	{locale}
	calendarLabel={es.ui.calendar}
	class={cn('w-full', className)}
	{...restProps as { type: 'single' }}
>
	{#snippet children({ months, weekdays })}
		<P.Header class="flex items-center justify-between gap-1">
			<P.PrevButton>
				{#snippet child({ props })}
					<button {...props} data-slot="calendar-nav" class={nav} aria-label={es.ui.prevMonth}>
						<ChevronLeftIcon class="size-4" aria-hidden="true" />
					</button>
				{/snippet}
			</P.PrevButton>
			{#if plain}
				<span
					class="text-base font-semibold"
					aria-live="polite"
					data-month={months[0]?.value.toString().slice(0, 7)}
				>
					{months[0] ? monthName(months[0].value) : ''}
				</span>
			{:else}
				<div class="flex min-w-0 items-center gap-2">
					<P.MonthSelect aria-label={es.ui.month} class={select} />
					<P.YearSelect aria-label={es.ui.year} class={select} />
				</div>
			{/if}
			<P.NextButton>
				{#snippet child({ props })}
					<button {...props} data-slot="calendar-nav" class={nav} aria-label={es.ui.nextMonth}>
						<ChevronRightIcon class="size-4" aria-hidden="true" />
					</button>
				{/snippet}
			</P.NextButton>
		</P.Header>
		{#each months as month (month.value)}
			<P.Grid class="mt-2 w-full border-collapse">
				<P.GridHead>
					<P.GridRow class="flex">
						{#each weekdays as day (day)}
							<P.HeadCell class="flex-1 text-center text-xs font-normal text-muted-foreground">
								{day}
							</P.HeadCell>
						{/each}
					</P.GridRow>
				</P.GridHead>
				<P.GridBody>
					{#each month.weeks as weekDates (weekDates)}
						<P.GridRow class="flex w-full">
							{#each weekDates as date (date)}
								<P.Cell {date} month={month.value} class="flex-1 p-0 text-center">
									<P.Day
										class={cn(
											'inline-flex h-11 w-full items-center justify-center rounded-lg text-sm tabular-nums outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 data-[today]:font-semibold data-[today]:underline data-[disabled]:pointer-events-none data-[disabled]:opacity-40 data-[unavailable]:line-through',
											range
												? 'data-[selected]:rounded-none data-[selected]:bg-muted data-[selection-start]:rounded-l-lg data-[selection-start]:bg-primary data-[selection-start]:text-primary-foreground data-[selection-end]:rounded-r-lg data-[selection-end]:bg-primary data-[selection-end]:text-primary-foreground'
												: 'data-[selected]:bg-primary data-[selected]:text-primary-foreground',
											plain
												? 'h-10 rounded-full text-base data-[outside-month]:invisible data-[selected]:font-semibold'
												: 'data-[outside-month]:text-muted-foreground/50'
										)}
									/>
								</P.Cell>
							{/each}
						</P.GridRow>
					{/each}
				</P.GridBody>
			</P.Grid>
		{/each}
	{/snippet}
</P.Root>
