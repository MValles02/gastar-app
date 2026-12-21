<script lang="ts">
	import ErrorScreen from '#lib/components/ErrorScreen.svelte';
</script>

<!-- Outside the (app) layout: a URL that matches no route, or an error on a signed-out page. -->
<main class="mx-auto w-full max-w-content px-gutter">
	<ErrorScreen />
</main>
