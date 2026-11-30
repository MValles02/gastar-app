<script lang="ts">
	import galicia from '#lib/assets/brands/galicia.png';
	import gmail from '#lib/assets/brands/gmail.svg';
	import mercadoPago from '#lib/assets/brands/mercado-pago.svg';

	/** The official mark of an import source, unmodified. Decorative: the name next to it says which one. */
	let { source, size = 'lead' }: { source: 'mp' | 'gmail' | 'galicia'; size?: 'lead' | 'hero' } =
		$props();

	const SRC = { mp: mercadoPago, gmail, galicia } as const;
</script>

<span class="logo" data-size={size}><img src={SRC[source]} alt="" /></span>

<style>
	.logo {
		--logo: var(--size-lead);
		display: inline-flex;
		flex: none;
		width: var(--logo);
		height: var(--logo);
		overflow: hidden;
		border-radius: var(--radius-pill);
		/* The brand files need a light ground in both themes; --on-primary is the near-white token that does not flip. */
		background: var(--on-primary);
		padding: var(--space-1);
	}

	.logo[data-size='hero'] {
		--logo: var(--size-hero);
		padding: var(--space-2);
	}

	img {
		width: 100%;
		height: 100%;
		object-fit: contain;
	}
</style>
