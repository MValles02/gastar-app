<script lang="ts">
	import google from '#lib/assets/brands/google.svg';
	import Button from '#lib/components/base/Button.svelte';
	import { es } from '#lib/copy/es.ts';

	// "Continuar con Google" above the email form of /login and /signup. A plain POST (no enhance):
	// the ?/google action answers with a 303 to Google, which the browser must follow itself.
</script>

<form method="POST" action="?/google" class="google">
	<Button type="submit" variant="outline" class="w-full">
		<img src={google} alt="" width="18" height="18" />
		{es.auth.google.continue}
	</Button>
	<p class="or" aria-hidden="true">{es.auth.google.or}</p>
</form>

<style>
	.google {
		display: flex;
		flex-direction: column;
		gap: var(--space-4);
	}

	.or {
		margin: 0;
		text-align: center;
		font-size: var(--text-sm);
		color: var(--color-muted-foreground);
	}
</style>
