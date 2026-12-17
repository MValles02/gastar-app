<script lang="ts">
	import galicia from '#lib/assets/brands/galicia.png';
	import gmail from '#lib/assets/brands/gmail.svg';
	import mercadoPago from '#lib/assets/brands/mercado-pago-symbol.svg';

	/** The official mark of an import source (Mercado Pago: its handshake symbol, cropped from the official file, on its brand cyan). Decorative: the name next to it says which one. */
	let { source, size = 'lead' }: { source: 'mp' | 'gmail' | 'galicia'; size?: 'lead' | 'hero' } =
		$props();

	const SRC = { mp: mercadoPago, gmail, galicia } as const;
</script>

<!-- The brand files need a light ground in both themes (primary-foreground does not flip); Mercado
     Pago's symbol sits on its brand cyan. -->
<span
	class={[
		'inline-flex flex-none overflow-hidden rounded-full',
		size === 'hero' ? 'size-hero p-2' : 'size-lead p-1',
		source === 'mp' ? 'bg-brand-mp' : 'bg-primary-foreground'
	]}
>
	<img class="size-full object-contain" src={SRC[source]} alt="" />
</span>
