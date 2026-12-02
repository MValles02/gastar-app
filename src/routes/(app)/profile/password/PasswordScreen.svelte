<script lang="ts">
	import { es } from '#lib/copy/es.ts';
	import FormScreen from '#lib/components/forms/FormScreen.svelte';
	import { closeAfterSave } from '#lib/components/forms/form-enhance.ts';
	import PasswordForm from './PasswordForm.svelte';
	import type { PageData } from './$types';

	let { data, onclose }: { data: PageData; onclose?: () => void } = $props();

	const changing = $derived(data.reauthMode === 'password');
</script>

<FormScreen
	title={changing ? es.profile.password.title : es.profile.password.createTitle}
	{onclose}
	onsaved={onclose &&
		closeAfterSave(onclose, changing ? es.profile.password.changed : es.profile.password.created)}
>
	<PasswordForm reauthMode={data.reauthMode} />
</FormScreen>
