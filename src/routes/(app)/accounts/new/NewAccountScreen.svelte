<script lang="ts">
	import AccountForm from '#lib/components/accounts/AccountForm.svelte';
	import { es } from '#lib/copy/es.ts';
	import FormScreen from '#lib/components/forms/FormScreen.svelte';
	import { closeAfterSave } from '#lib/components/forms/form-enhance.ts';

	let { onclose }: { onclose?: () => void } = $props();
</script>

<FormScreen title={es.accounts.new} {onclose} onsaved={onclose && closeAfterSave(onclose)}>
	<AccountForm initial={{}} />
</FormScreen>
