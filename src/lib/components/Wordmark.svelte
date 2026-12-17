<script lang="ts">
	import { es } from '#lib/copy/es.ts';
</script>

<span class="inline-flex items-center gap-2">
	<svg class="size-control" viewBox="0 0 28 28" aria-hidden="true">
		<rect class="fill-primary" width="28" height="28" rx="8" />
		<path
			class="fill-none stroke-primary-foreground"
			stroke-width="2.25"
			stroke-linecap="round"
			d="M8 10.5h8M8 17h12"
		/>
	</svg>
	<span class="font-body text-page leading-none font-bold text-foreground">{es.ui.appName}</span>
</span>
