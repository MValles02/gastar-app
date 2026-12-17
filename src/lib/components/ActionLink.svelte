<script lang="ts">
	import { resolve } from '$app/paths';

	/** Green text link for section actions ("Ver todos"); `href` is an unresolved app path. */
	let { href, label, onclick }: { href: string; label: string; onclick?: (e: MouseEvent) => void } =
		$props();
</script>

<a
	class="inline-flex min-h-control items-center font-size-sm font-medium text-link no-underline"
	href={resolve(href as '')}
	{onclick}
>
	{label}
</a>
