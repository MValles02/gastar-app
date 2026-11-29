<script lang="ts">
	import { formatMoney } from '#lib/money.ts';
	import { es } from '#lib/copy/es.ts';
	import { cssVars } from '#lib/css-vars.ts';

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
</script>

<div class="chart" data-tone={tone}>
	<svg viewBox="0 0 {W} {H}" preserveAspectRatio="none" aria-hidden="true">
		<polygon class="area" points={area} />
		<line
			class="ideal"
			x1="0"
			y1={y(0)}
			x2={W}
			y2={y(budget)}
			stroke-dasharray="1 5"
			stroke-linecap="round"
			vector-effect="non-scaling-stroke"
		/>
		<polyline class="spend" points={line} vector-effect="non-scaling-stroke" />
	</svg>
	<span
		class="dot"
		aria-hidden="true"
		{@attach cssVars({
			'--x': `${(today / days) * 100}%`,
			'--y': `${(y(points[today]) / H) * 100}%`
		})}
	></span>
	<p class="visually-hidden">{text}</p>
</div>

<style>
	.chart {
		/* --link, not --primary: the dark primary is 2.3:1 on the card. */
		--pace: var(--link);
		position: relative;
		height: 5.5rem;
	}

	.chart[data-tone='warning'] {
		--pace: var(--warning);
	}

	.chart[data-tone='bad'] {
		--pace: var(--negative);
	}

	svg {
		display: block;
		width: 100%;
		height: 100%;
		overflow: visible;
	}

	.area {
		fill: color-mix(in srgb, var(--pace) 12%, transparent);
	}

	.ideal {
		stroke: var(--border-strong);
		stroke-width: 1.5;
	}

	.spend {
		fill: none;
		stroke: var(--pace);
		stroke-width: 2;
		stroke-linejoin: round;
		stroke-linecap: round;
	}

	.dot {
		position: absolute;
		left: var(--x);
		top: var(--y);
		width: 0.75rem;
		height: 0.75rem;
		box-sizing: border-box;
		transform: translate(-50%, -50%);
		border: 3px solid var(--surface);
		border-radius: 50%;
		background: var(--pace);
		outline: 1.5px solid var(--pace);
	}
</style>
