<script lang="ts">
	import { resolve } from '$app/paths';

	/** Green text link for section actions ("Ver todos"); `href` is an unresolved app path. */
	let { href, label, onclick }: { href: string; label: string; onclick?: (e: MouseEvent) => void } =
		$props();
</script>

<a class="action" href={resolve(href as '')} {onclick}>{label}</a>

<style>
	.action {
		display: inline-flex;
		align-items: center;
		min-height: var(--spacing-control);
		color: var(--color-link);
		font-size: var(--text-sm);
		font-weight: 500;
		text-decoration: none;
	}
</style>
