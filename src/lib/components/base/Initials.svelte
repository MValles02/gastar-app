<script lang="ts">
	/** The user's initials in a primary circle: the profile link in the top bar and the side menu. */
	let { initials }: { initials: string } = $props();

	const CIRCLE =
		'inline-flex size-control flex-none items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground';
</script>

<span class={CIRCLE} aria-hidden="true">{initials}</span>
