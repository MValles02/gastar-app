<script lang="ts">
	import galicia from '#lib/assets/brands/galicia.png';
	import gmail from '#lib/assets/brands/gmail.svg';
	import mercadoPago from '#lib/assets/brands/mercado-pago-symbol.svg';

	/** The official mark of an import source (Mercado Pago: its handshake symbol, cropped from the official file, on its brand cyan). Decorative: the name next to it says which one. */
	let { source, size = 'lead' }: { source: 'mp' | 'gmail' | 'galicia'; size?: 'lead' | 'hero' } =
		$props();

	const SRC = { mp: mercadoPago, gmail, galicia } as const;
</script>

<span class="logo" data-size={size} data-source={source}><img src={SRC[source]} alt="" /></span>

<!-- eslint-disable gastar/no-raw-color -- Mercado Pago's brand cyan, defined once below -->
<style>
	.logo {
		--logo: var(--spacing-lead);
		display: inline-flex;
		flex: none;
		width: var(--logo);
		height: var(--logo);
		overflow: hidden;
		border-radius: var(--radius-pill);
		/* The brand files need a light ground in both themes; --on-primary is the near-white token that does not flip. */
		background: var(--color-primary-foreground);
		padding: var(--space-1);
	}

	/* Mercado Pago's symbol sits on its brand cyan, not the light ground. */
	.logo[data-source='mp'] {
		--brand-mp: #00bcff;
		background: var(--brand-mp);
	}

	.logo[data-size='hero'] {
		--logo: var(--spacing-hero);
		padding: var(--space-2);
	}

	img {
		width: 100%;
		height: 100%;
		object-fit: contain;
	}
</style>
