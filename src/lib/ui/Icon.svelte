<script lang="ts" module>
	export type IconName =
		| 'links' | 'rechts' | 'auf' | 'ab' | 'winkel' | 'bogen' | 'plus' | 'minus' | 'haken' | 'fehler' | 'warn' | 'info' | 'drehen' | 'video' | 'weg' | 'hoch' | 'zu'
		| 'abspielen' | 'pause' | 'bild-zurueck' | 'bild-vor' | 'kamera' | 'datei' | 'teilen' | 'holen' | 'menue' | 'inhalt' | 'griff'
		| 'bewegen' | 'linie' | 'pfeil' | 'kreis' | 'rueckgaengig' | 'stift';
</script>

<script lang="ts">
	// Authored icons in one stroke (DESIGN.md › Shapes): 2.25 px, square ends, mitre joins, 22 px by default. Three of them
	// tell what a row or a text button opens (DESIGN.md › Richtungszeichen): `winkel` a page, `bogen` a sheet, `hoch` what
	// folds out, turned by 180 degrees while it is closed.
	let { name, size = 22 }: { name: IconName; size?: number } = $props();
</script>

<svg class="icon" data-icon={name} viewBox="0 0 24 24" style:width="{size}px" style:height="{size}px" aria-hidden="true">
	{#if name === 'links'}
		<path d="M19 12H5M11 6l-6 6 6 6" />
	{:else if name === 'rechts'}
		<path d="M5 12h14M13 6l6 6-6 6" />
	{:else if name === 'auf'}
		<path d="M12 19V5M6 11l6-6 6 6" />
	{:else if name === 'ab'}
		<path d="M12 5v14M6 13l6 6 6-6" />
	{:else if name === 'winkel'}
		<path d="M9 5l7 7-7 7" />
	{:else if name === 'bogen'}
		<path d="M5 13l7-7 7 7M5 19h14" />
	{:else if name === 'minus'}
		<path d="M5 12h14" />
	{:else if name === 'plus'}
		<path d="M12 5v14M5 12h14" />
	{:else if name === 'haken'}
		<path d="M4.5 12.5l5 5L19.5 7" />
	{:else if name === 'fehler'}
		<rect x="3" y="3" width="18" height="18" /><path d="M8.5 8.5l7 7M15.5 8.5l-7 7" />
	{:else if name === 'warn'}
		<path d="M12 3l10 18H2z" /><path d="M12 10v5M12 17.5v1" />
	{:else if name === 'info'}
		<rect x="3" y="3" width="18" height="18" /><path d="M12 11v6M12 7v1" />
	{:else if name === 'video'}
		<path d="M3 6h13v12H3zM16 10l5-3v10l-5-3" />
	{:else if name === 'weg'}
		<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" />
	{:else if name === 'hoch'}
		<path d="M5 15l7-7 7 7" />
	{:else if name === 'zu'}
		<path d="M6 6l12 12M18 6L6 18" />
	{:else if name === 'abspielen'}
		<path d="M7 5l12 7-12 7z" fill="currentColor" />
	{:else if name === 'pause'}
		<path d="M8 5v14M16 5v14" stroke-width="4" />
	{:else if name === 'bild-zurueck'}
		<path d="M6 5v14M18 6l-8 6 8 6z" />
	{:else if name === 'bild-vor'}
		<path d="M18 5v14M6 6l8 6-8 6z" />
	{:else if name === 'kamera'}
		<path d="M3 8h4l2-3h6l2 3h4v11H3z" /><circle cx="12" cy="13" r="3.5" />
	{:else if name === 'datei'}
		<path d="M6 3h8l4 4v14H6zM14 3v4h4" />
	{:else if name === 'teilen'}
		<path d="M12 15V3M7 8l5-5 5 5M5 12v8h14v-8" />
	{:else if name === 'holen'}
		<path d="M12 3v12M7 10l5 5 5-5M5 20h14" />
	{:else if name === 'menue'}
		<path d="M3 6h18M3 12h18M3 18h18" />
	{:else if name === 'inhalt'}
		<path d="M10.1 6h9.8M10.1 12h9.8M10.1 18h9.8M4.1 6h.8M4.1 12h.8M4.1 18h.8" />
	{:else if name === 'griff'}
		<path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" />
	{:else if name === 'bewegen'}
		<path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3" />
	{:else if name === 'linie'}
		<path d="M5 19L19 5" />
	{:else if name === 'pfeil'}
		<path d="M5 19L18.5 5.5M9 5h10v10" />
	{:else if name === 'kreis'}
		<circle cx="12" cy="12" r="8" />
	{:else if name === 'rueckgaengig'}
		<path d="M9 4L4 9l5 5M4 9h10a5.5 5.5 0 0 1 0 11H8" />
	{:else if name === 'stift'}
		<path d="M4 20v-4.5L15.5 4 20 8.5 8.5 20zM12.5 7l4.5 4.5" />
	{:else if name === 'drehen'}
		<path d="M3 9h10v12H3zM7 18h2M9 3h2a8 8 0 0 1 8 8v3M16 11l3 3 3-3" />
	{/if}
</svg>
