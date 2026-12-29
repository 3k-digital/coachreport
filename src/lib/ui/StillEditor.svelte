<script lang="ts">
	import { feelChoice } from '#lib/app/haptics.svelte.ts';
	import { feldVon, schiebe, zoome, zoomMax, type Punkt } from '#lib/still/crop.ts';
	import { FARBE, griffBei, imBild, laenge, verschoben, zeichneMarken, type Art, type Markierung } from '#lib/still/marks.ts';
	import type { Bearbeitung } from '#lib/video/still.ts';
	import Button from './Button.svelte';
	import { releaseAfterPointer } from './focus.ts';
	import Icon, { type IconName } from './Icon.svelte';

	/**
	 * The frame before it becomes a still: choose the part it shows, put marks on it. What stands on the stage is what
	 * goes into the report. Two fingers and the mouse wheel always work on the part; one finger does what the tool says.
	 * Marks are changed with „Bewegen“ only, so that a second line can begin where the first one ends.
	 */
	type Props = {
		/** The frame in the full size of the video. */
		bild: HTMLCanvasElement;
		bearbeitung: Bearbeitung;
		busy?: boolean;
		onfertig: () => void;
	};

	let { bild, bearbeitung = $bindable(), busy = false, onfertig }: Props = $props();

	type Werkzeug = 'bewegen' | Art;
	const WERKZEUGE: { key: Werkzeug; name: string; icon: IconName }[] = [
		{ key: 'bewegen', name: 'Bewegen', icon: 'bewegen' },
		{ key: 'linie', name: 'Linie', icon: 'linie' },
		{ key: 'pfeil', name: 'Pfeil', icon: 'pfeil' },
		{ key: 'kreis', name: 'Kreis', icon: 'kreis' }
	];
	const ZEICHNEN: Record<Art, string> = {
		linie: 'Von einem Ende zum anderen ziehen.',
		pfeil: 'Zur Stelle hin ziehen, auf die er zeigt.',
		kreis: 'Von der Mitte nach außen ziehen.'
	};

	/** Free room around the picture: a line at the edge must not begin the Back gesture of Android. */
	const LUFT = 12;
	/** A finger this close has hold of a mark; the mouse is more exact. */
	const NAH = { finger: 24, maus: 12 };
	/** Anything shorter was a tap. */
	const KUERZESTE = 12;
	const GRIFF = 11;

	const masse = $derived({ breite: bild.width, hoehe: bild.height });
	const feld = $derived(feldVon(bearbeitung.ausschnitt, masse));
	const max = $derived(zoomMax(masse));

	let werkzeug = $state<Werkzeug>('bewegen');
	let gewaehlt = $state<number | null>(null);
	/** The marks before each change. */
	let verlauf = $state.raw<Markierung[][]>([]);
	const griffe = $derived(werkzeug === 'bewegen' && gewaehlt !== null ? bearbeitung.markierungen[gewaehlt] : undefined);

	// ---- the picture on the stage

	let platzB = $state(0);
	let platzH = $state(0);
	const ansicht = $derived.by(() => {
		const f = Math.max(0, Math.min((platzB - 2 * LUFT) / masse.breite, (platzH - 2 * LUFT) / masse.hoehe));
		return { b: Math.floor(masse.breite * f), h: Math.floor(masse.hoehe * f) };
	});
	let canvas: HTMLCanvasElement | undefined = $state();

	$effect(() => {
		const { b, h } = ansicht;
		const { markierungen } = bearbeitung;
		const jetzt = feld;
		const m = griffe;
		if (!canvas || !b || !h) return;
		const ziel = canvas;
		const id = requestAnimationFrame(() => male(ziel, b, h, jetzt, markierungen, m));
		return () => cancelAnimationFrame(id);
	});

	function male(ziel: HTMLCanvasElement, b: number, h: number, f: typeof feld, marken: Markierung[], m: Markierung | undefined): void {
		const ctx = ziel.getContext('2d');
		if (!ctx) return;
		const dicht = Math.min(devicePixelRatio, 3);
		const [pb, ph] = [Math.round(b * dicht), Math.round(h * dicht)];
		if (ziel.width !== pb || ziel.height !== ph) [ziel.width, ziel.height] = [pb, ph];
		ctx.imageSmoothingQuality = 'high';
		ctx.drawImage(bild, f.x, f.y, f.b, f.h, 0, 0, pb, ph);
		zeichneMarken(ctx, marken, f, pb, ph);
		if (!m) return;
		const seite = GRIFF * dicht;
		ctx.fillStyle = '#ffffff';
		ctx.strokeStyle = FARBE;
		ctx.lineWidth = 2 * dicht;
		for (const p of [m.von, m.bis]) {
			const [x, y] = [((p.x - f.x) * pb) / f.b - seite / 2, ((p.y - f.y) * ph) / f.h - seite / 2];
			ctx.fillRect(x, y, seite, seite);
			ctx.strokeRect(x, y, seite, seite);
		}
	}

	// ---- fingers and mouse

	type Zug =
		| { art: 'schieben'; bei: Punkt }
		/** `ab`: where the finger came down in the frame; `war`: the mark as it was then. */
		| { art: 'marke'; vorher: Markierung[]; index: number; teil: 'von' | 'bis' | 'ganz'; ab: Punkt; war: Markierung; neu: boolean }
		| { art: 'zwei'; abstand: number; mitte: Punkt }
		/** One of two fingers is up. The other one must not begin a line. */
		| { art: 'aus' };
	let zug: Zug | null = null;
	const zeiger = new Map<number, Punkt>();

	/** The place in the picture on the stage, in px of the screen. */
	function ort(event: MouseEvent): Punkt {
		const r = canvas!.getBoundingClientRect();
		return { x: event.clientX - r.left, y: event.clientY - r.top };
	}
	const jePx = () => feld.b / ansicht.b;
	const zuBild = (p: Punkt): Punkt => ({ x: feld.x + p.x * jePx(), y: feld.y + p.y * jePx() });
	function paar(): { abstand: number; mitte: Punkt } {
		const [a, b] = [...zeiger.values()];
		return { abstand: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), mitte: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
	}

	const setzeAusschnitt = (ausschnitt: Bearbeitung['ausschnitt']) => (bearbeitung = { ...bearbeitung, ausschnitt });
	const setzeMarken = (markierungen: Markierung[]) => (bearbeitung = { ...bearbeitung, markierungen });

	function onpointerdown(event: PointerEvent & { currentTarget: HTMLElement }): void {
		if (busy || !canvas || !ansicht.b || (event.pointerType === 'mouse' && event.button !== 0)) return;
		event.currentTarget.setPointerCapture(event.pointerId);
		const p = ort(event);
		zeiger.set(event.pointerId, p);
		if (zeiger.size === 2) {
			brichAb();
			zug = { art: 'zwei', ...paar() };
		} else if (zeiger.size === 1) {
			const ab = zuBild(p);
			if (werkzeug === 'bewegen') zug = greife(ab, event.pointerType === 'mouse' ? NAH.maus : NAH.finger) ?? { art: 'schieben', bei: p };
			else {
				const vorher = bearbeitung.markierungen;
				const von = imBild(ab, masse);
				zug = { art: 'marke', vorher, index: vorher.length, teil: 'bis', ab: von, war: { art: werkzeug, von, bis: von }, neu: true };
			}
		}
	}

	function greife(ab: Punkt, radius: number): Zug | null {
		const vorher = bearbeitung.markierungen;
		const griff = griffBei(vorher, ab, radius * jePx());
		gewaehlt = griff?.index ?? null;
		if (!griff) return null;
		let war = vorher[griff.index];
		// A circle is taken anywhere on its line.
		if (war.art === 'kreis' && griff.teil === 'bis') {
			const f = laenge(war) / Math.max(1, Math.hypot(ab.x - war.von.x, ab.y - war.von.y));
			war = { ...war, bis: { x: war.von.x + (ab.x - war.von.x) * f, y: war.von.y + (ab.y - war.von.y) * f } };
		}
		return { art: 'marke', vorher, ...griff, ab, war, neu: false };
	}

	function onpointermove(event: PointerEvent): void {
		if (!zeiger.has(event.pointerId) || !zug) return;
		const p = ort(event);
		zeiger.set(event.pointerId, p);
		if (zug.art === 'schieben') {
			setzeAusschnitt(schiebe(bearbeitung.ausschnitt, masse, (zug.bei.x - p.x) * jePx(), (zug.bei.y - p.y) * jePx()));
			zug.bei = p;
		} else if (zug.art === 'marke') {
			const { vorher, index, teil, ab, war } = zug;
			const hier = zuBild(p);
			const [dx, dy] = [hier.x - ab.x, hier.y - ab.y];
			const m = teil === 'ganz' ? verschoben(war, dx, dy, masse) : { ...war, [teil]: imBild({ x: war[teil].x + dx, y: war[teil].y + dy }, masse) };
			setzeMarken(vorher.toSpliced(index, 1, m));
		} else if (zug.art === 'zwei') {
			const { abstand, mitte } = paar();
			const a = schiebe(bearbeitung.ausschnitt, masse, (zug.mitte.x - mitte.x) * jePx(), (zug.mitte.y - mitte.y) * jePx());
			setzeAusschnitt(a);
			setzeAusschnitt(zoome(a, masse, (a.zoom * abstand) / zug.abstand, zuBild(mitte)));
			zug = { art: 'zwei', abstand, mitte };
		}
	}

	function onpointerup(event: PointerEvent): void {
		if (!zeiger.delete(event.pointerId)) return;
		if (zug?.art === 'marke') {
			const { vorher, index, neu } = zug;
			const m = bearbeitung.markierungen[index];
			if (neu && (!m || laenge(m) / jePx() < KUERZESTE)) setzeMarken(vorher);
			else if (bearbeitung.markierungen !== vorher) {
				verlauf = [...verlauf, vorher];
				gewaehlt = index;
			}
		}
		zug = zeiger.size ? { art: 'aus' } : null;
	}

	function onpointercancel(event: PointerEvent): void {
		if (!zeiger.delete(event.pointerId)) return;
		brichAb();
		zug = zeiger.size ? { art: 'aus' } : null;
	}

	/** What the finger was doing to a mark did not count. */
	function brichAb(): void {
		if (zug?.art === 'marke') setzeMarken(zug.vorher);
	}

	function onwheel(event: WheelEvent): void {
		event.preventDefault();
		if (busy || !canvas || !ansicht.b) return;
		// A pinch on a touchpad comes as a wheel with Ctrl and in much smaller steps.
		const weg = event.deltaY * (event.deltaMode === 1 ? 33 : 1) * (event.ctrlKey ? 6 : 1);
		setzeAusschnitt(zoome(bearbeitung.ausschnitt, masse, bearbeitung.ausschnitt.zoom * 2 ** (-weg / 500), zuBild(ort(event))));
	}

	/**
	 * Chrome on Android otherwise takes the end of a drag for a fling and swallows the next tap, so the tool chosen after a
	 * line would not count (as in drag.ts). Not passive, so it is no attribute.
	 */
	const keinSchwung = (stage: HTMLElement) => {
		const halt = (event: TouchEvent) => event.cancelable && event.preventDefault();
		stage.addEventListener('touchmove', halt, { passive: false });
		return () => stage.removeEventListener('touchmove', halt);
	};

	// ---- buttons and keys

	const mitte = () => ({ x: feld.x + feld.b / 2, y: feld.y + feld.h / 2 });

	function zurueck(): void {
		const vorher = verlauf.at(-1);
		if (!vorher || zug) return;
		verlauf = verlauf.slice(0, -1);
		gewaehlt = null;
		setzeMarken(vorher);
	}

	function loesche(): void {
		if (!griffe || gewaehlt === null || zug) return;
		verlauf = [...verlauf, bearbeitung.markierungen];
		setzeMarken(bearbeitung.markierungen.toSpliced(gewaehlt, 1));
		gewaehlt = null;
	}

	function onkeydown(event: KeyboardEvent): void {
		if (busy) return;
		if ((event.ctrlKey || event.metaKey) && !event.shiftKey && event.key.toLowerCase() === 'z') zurueck();
		else if (event.key === 'Delete' || event.key === 'Backspace') loesche();
		else return;
		event.preventDefault();
	}

	/** The arrows move the part while the stage has the focus. */
	function onstagekey(event: KeyboardEvent): void {
		const richtung = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
		if (!richtung || busy) return;
		event.preventDefault();
		setzeAusschnitt(schiebe(bearbeitung.ausschnitt, masse, (richtung[0] * feld.b) / 20, (richtung[1] * feld.h) / 20));
	}

	const zoomText = $derived(bearbeitung.ausschnitt.zoom.toFixed(1).replace('.', ','));
</script>

<svelte:window {onkeydown} />

<div class="editor"><div class="flaeche">
	<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions (the arrows move the part) -->
	<div
		class={['buehne', { zeichnet: werkzeug !== 'bewegen' }]}
		role="group"
		aria-label="Bild, Ausschnitt {zoomText}-fach, Markierungen: {bearbeitung.markierungen.length}"
		data-footage
		tabindex="0"
		bind:clientWidth={platzB}
		bind:clientHeight={platzH}
		{onpointerdown}
		{onpointermove}
		{onpointerup}
		{onpointercancel}
		{onwheel}
		onkeydown={onstagekey}
		{@attach keinSchwung}
	>
		<canvas bind:this={canvas} style:width="{ansicht.b}px" style:height="{ansicht.h}px"></canvas>
	</div>
	<div class="bedienung">
		<p>
			{#if werkzeug === 'bewegen'}
				<span class="finger">Ziehen verschiebt, zwei Finger vergrößern.</span><span class="maus">Ziehen verschiebt, das Mausrad vergrößert.</span>
			{:else}
				{ZEICHNEN[werkzeug]}
			{/if}
		</p>
		<div class="zeile">
			<input
				type="range"
				aria-label="Vergrößerung"
				aria-valuetext="{zoomText}-fach"
				min="0"
				max={Math.log2(max)}
				step="0.01"
				disabled={max === 1 || busy}
				style:--stand="{max > 1 ? (100 * Math.log2(bearbeitung.ausschnitt.zoom)) / Math.log2(max) : 0}%"
				bind:value={() => Math.log2(bearbeitung.ausschnitt.zoom), (v) => setzeAusschnitt(zoome(bearbeitung.ausschnitt, masse, 2 ** v, mitte()))}
			/>
			<output>{zoomText}×</output>
			<Button variant="flach" symbol aria-label="Rückgängig" title="Rückgängig (Strg+Z)" disabled={!verlauf.length || busy} onclick={zurueck}><Icon name="rueckgaengig" /></Button>
			<Button variant="flach" symbol aria-label="Markierung löschen" title="Markierung löschen (Entf)" disabled={!griffe || busy} onclick={loesche}><Icon name="weg" /></Button>
		</div>
		<div class="werkzeuge" role="group" aria-label="Werkzeug">
			{#each WERKZEUGE as w (w.key)}
				<button
					type="button"
					aria-pressed={werkzeug === w.key}
					disabled={busy}
					onclick={(event) => {
						werkzeug = w.key;
						feelChoice();
						releaseAfterPointer(event);
					}}
				>
					<Icon name={w.icon} /><small>{w.name}</small>
				</button>
			{/each}
		</div>
		<div class="schluss"><Button variant="tinte" full {busy} busyLabel="Wird übernommen" onclick={onfertig}>Übernehmen</Button></div>
	</div>
</div></div>

<style>
	.editor {
		container-type: size;
		flex: 1;
		min-height: 0;
	}
	.flaeche {
		display: grid;
		grid-template: minmax(0, 1fr) auto / minmax(0, 1fr);
		height: 100%;
	}
	.buehne {
		position: relative;
		display: grid;
		place-items: center;
		min-width: 0;
		min-height: 0;
		overflow: hidden;
		background: var(--color-footage);
		cursor: grab;
		touch-action: none;
		user-select: none;
		-webkit-user-select: none;
		-webkit-touch-callout: none;
	}
	.buehne:active {
		cursor: grabbing;
	}
	.buehne.zeichnet {
		cursor: crosshair;
	}
	.buehne:focus-visible {
		outline-offset: -2px;
	}
	/* It never holds its place open: the stage tells it how large it may be. */
	canvas {
		position: absolute;
		inset: 0;
		margin: auto;
	}
	.bedienung {
		display: flex;
		flex-direction: column;
		background: var(--color-ground);
	}
	p {
		margin: 0;
		padding: 8px 12px 0;
		font-size: 14px;
		line-height: 1.4;
		color: var(--color-text-muted);
	}
	.maus {
		display: none;
	}
	@media (pointer: fine) {
		.maus {
			display: inline;
		}
		.finger {
			display: none;
		}
	}
	/* In a narrow column the buttons go below the slider. */
	.zeile {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		padding: 0 4px 0 12px;
	}
	output {
		width: 48px;
		text-align: right;
		font-family: var(--font-mono);
		font-size: 13px;
		font-weight: 500;
		font-variant-numeric: tabular-nums;
		color: var(--color-text);
	}
	/* Like the time bar: a track of 4 px, the part gone in steel blue, a mark in ink. */
	input {
		flex: 1 1 120px;
		min-width: 0;
		height: var(--ziel);
		margin: 0;
		appearance: none;
		background: linear-gradient(to right, var(--color-pulse) var(--stand), var(--color-divider) var(--stand)) center / 100% 4px no-repeat;
		touch-action: none;
	}
	input::-webkit-slider-thumb {
		appearance: none;
		width: 10px;
		height: 22px;
		border: 0;
		border-radius: 0;
		background: var(--color-text-strong);
	}
	input::-moz-range-thumb {
		width: 10px;
		height: 22px;
		border: 0;
		border-radius: 0;
		background: var(--color-text-strong);
	}
	input:disabled {
		opacity: 0.4;
	}
	.werkzeuge {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		border-top: 1px solid var(--color-border-soft);
	}
	.werkzeuge button {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 1px;
		min-height: 48px;
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--color-text);
	}
	.werkzeuge button:focus-visible {
		outline-offset: -2px;
	}
	small {
		font-size: 11px;
		font-weight: 500;
		line-height: 13px;
		color: var(--color-text-muted);
	}
	.werkzeuge [aria-pressed='true'],
	[aria-pressed='true'] small {
		color: var(--color-pulse-text);
	}
	.werkzeuge [aria-pressed='true'] {
		background: var(--color-pulse-weak);
	}
	@media (hover: hover) {
		.werkzeuge button:hover:not(:disabled, [aria-pressed='true']) {
			background: var(--color-surface);
		}
	}
	.schluss {
		padding: 8px 12px calc(12px + env(safe-area-inset-bottom));
		border-top: 1px solid var(--color-border-soft);
	}

	/* Side by side where there is more width than height: on the PC and on a phone held sideways. */
	@container (min-aspect-ratio: 1/1) {
		.flaeche {
			grid-template: minmax(0, 1fr) / minmax(0, 1fr) clamp(208px, 28cqw, 300px);
		}
		.bedienung {
			overflow-y: auto;
			border-left: 1px solid var(--color-border-soft);
		}
		/* The main action at the lower edge, for the thumb of the hand that holds the phone. */
		.schluss {
			margin-top: auto;
		}
	}
</style>
