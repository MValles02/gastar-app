<script lang="ts">
	import google from '#lib/assets/brands/google.svg';
	import Button from '#lib/components/base/Button.svelte';
	import { es } from '#lib/copy/es.ts';

	// "Continuar con Google" above the email form of /login and /signup. A plain POST (no enhance):
	// the ?/google action answers with a 303 to Google, which the browser must follow itself.
</script>

<form method="POST" action="?/google" class="flex flex-col gap-4">
	<Button type="submit" variant="outline" class="w-full">
		<img src={google} alt="" width="18" height="18" />
		{es.auth.google.continue}
	</Button>
	<p class="text-center font-size-sm text-muted-foreground" aria-hidden="true">
		{es.auth.google.or}
	</p>
</form>
