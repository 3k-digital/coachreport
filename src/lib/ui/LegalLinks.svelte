<script lang="ts">
	/**
	 * Impressum, Datenschutz and Über on the pages a start ends on when the app cannot start (spec 11.1, 4.10,
	 * 10.2, 10.3): the legal pages stay reachable without the app's storage.
	 */
</script>

<nav class="links" aria-label="Rechtliches">
	<a href="/impressum">Impressum</a>
	<a href="/datenschutz">Datenschutz</a>
	<a href="/ueber">Über</a>
</nav>

<style>
	.links {
		display: flex;
		flex-wrap: wrap;
		gap: 0 16px;
	}
	/* Links in the footer keep the 44 px target of the draft (DESIGN.md › Knöpfe). */
	.links a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		font-size: 15px;
	}
</style>
