<script lang="ts" module>
	import FieldError from '#lib/components/base/FieldError.svelte';
	import type { ReauthMode } from '#lib/server/reauth.ts';

	/** A Google-only user confirms by signing in again: always when stale, and when recent only after a post asked for it. */
	export function needsGoogleReauth(mode: ReauthMode, asked: boolean): boolean {
		return mode === 'stale' || (mode === 'recent' && asked);
	}
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import Button from '#lib/components/base/Button.svelte';
	import { es } from '#lib/copy/es.ts';

	let { action, message, children }: { action: string; message?: string; children: Snippet } =
		$props();
</script>

{@render children()}
<FieldError {message} />
<!-- Plain form: it leaves for Google with a full navigation. -->
<form method="POST" {action}>
	<Button type="submit">{es.profile.reauth.confirm}</Button>
</form>

<style>
</style>
