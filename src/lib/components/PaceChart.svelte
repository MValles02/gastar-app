<script lang="ts">
	import { formatMoney } from '#lib/money.ts';
	import { es } from '#lib/copy/es.ts';

	/** Month spend (running total per day, `points[0]` = 0) against an even pace of `budget`, in plan pesos. `tone` colours the line: ok (--link), warning or bad. */
	let {
		points,
		days,
		budget,
		tone
	}: { points: number[]; days: number; budget: number; tone: 'ok' | 'warning' | 'bad' } = $props();

	const W = 300;
	const H = 88;
	const TOP = 8;
	let today = $derived(points.length - 1);
	let max = $derived(Math.max(budget, ...points));
	const x = (d: number) => (d / days) * W;
	let y = $derived((v: number) => H - (v / max) * (H - TOP));
	let line = $derived(points.map((v, d) => `${x(d)},${y(v)}`).join(' '));
	let area = $derived(`0,${H} ${line} ${x(today)},${H}`);
	let text = $derived(
		es.home.paceSummary(
			formatMoney(points[today], 'ARS'),
			formatMoney(budget, 'ARS'),
			today,
			days,
			formatMoney(Math.round((budget * today) / days), 'ARS')
		)
	);
	const PACE = { ok: 'text-link', warning: 'text-warning', bad: 'text-destructive' };
</script>

<!-- The pace colour (currentColor): --link, not --primary, as the dark primary is 2.3:1 on the card. -->
<div class={['relative h-22', PACE[tone]]}>
	<svg
		class="block size-full overflow-visible"
		viewBox="0 0 {W} {H}"
		preserveAspectRatio="none"
		aria-hidden="true"
	>
		<polygon class="fill-current/12" points={area} />
		<line
			class="stroke-input"
			stroke-width="1.5"
			x1="0"
			y1={y(0)}
			x2={W}
			y2={y(budget)}
			stroke-dasharray="1 5"
			stroke-linecap="round"
			vector-effect="non-scaling-stroke"
		/>
		<polyline
			class="fill-none stroke-current"
			points={line}
			stroke-width="2"
			stroke-linejoin="round"
			stroke-linecap="round"
			vector-effect="non-scaling-stroke"
		/>
	</svg>
	<!-- No viewBox, so the dot stays round while the chart stretches; cx/cy are percentages. -->
	<svg class="absolute inset-0 size-full overflow-visible" aria-hidden="true">
		<circle
			class="fill-current stroke-card"
			r="0.375rem"
			stroke-width="3"
			cx="{(today / days) * 100}%"
			cy="{(y(points[today]) / H) * 100}%"
		/>
	</svg>
	<p class="sr-only">{text}</p>
</div>
