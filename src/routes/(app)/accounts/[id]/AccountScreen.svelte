<script lang="ts">
	import FormScreen from '#lib/components/forms/FormScreen.svelte';
	import { patchShallow } from '#lib/open-shallow.ts';
	import AccountDetail from './AccountDetail.svelte';
	import type { PageData } from './$types';

	let { data, onclose }: { data: PageData; onclose?: () => void } = $props();

	// A reload (archive, Deshacer, the drawer's refresh) brings the stored account back in; a save sets it at once.
	let detail = $derived({ account: data.account, balance: data.balance });
</script>

<FormScreen title={detail.account.name} {onclose} drawerProps={{ hideTitle: true }}>
	<AccountDetail
		{detail}
		actions={data.actions}
		onsaved={(next) => {
			detail = next;
			patchShallow('account', next);
		}}
	/>
</FormScreen>
