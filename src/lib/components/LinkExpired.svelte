<script lang="ts">
	import type { Snippet } from 'svelte';
	import { resolve } from '$app/paths';
	import AuthPage from '#lib/components/AuthPage.svelte';
	import Button from '#lib/components/base/Button.svelte';
	import { es } from '#lib/copy/es.ts';

	// "Enlace vencido" screen of the reset and verify links. `children` is the primary action
	// (ask for a new link); the outline "Ir a Ingresar" always follows.
	let { description, children }: { description: string; children: Snippet } = $props();
</script>

<AuthPage back={resolve('login')} icon="clock" title={es.auth.expired.title} {description}>
	{@render children()}
	<Button href={resolve('login')} variant="outline" class="w-full">
		{es.auth.expired.toLogin}
	</Button>
</AuthPage>
