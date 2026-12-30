<script lang="ts">
	import { onDestroy, tick, untrack } from 'svelte';
	import { layout } from '#lib/app/layout.svelte.ts';
	import { closeSheet, openSheet, sheets } from '#lib/app/nav.svelte.ts';
	import type { PdfInput } from '#lib/pdf/layout.ts';
	import { renderPreview } from '#lib/pdf/preview.ts';
	import { useFrame } from '#lib/report/frame.svelte.ts';
	import Button from './Button.svelte';
	import { drag } from './drag.ts';
	import Sheet from './Sheet.svelte';

	/**
	 * What the PDF will look like, drawn by the code that writes the file (spec 2, 9). PC: every page on the stage, which
	 * rolls. Phone: the first page on the stage, all of them in a sheet that enlarges them. It is a picture only: the PDF
	 * goes out without it, too.
	 */
	type Props = {
		/** Changes with everything the PDF shows; null while that is not known yet. */
		stand: string | null;
		input: () => Promise<PdfInput>;
		/** The PDF itself is being made. It goes first: nothing is drawn until it is done. */
		wartet: boolean;
	};

	let { stand, input, wartet }: Props = $props();

	/** So long after the last change the pages are drawn again. */
	const PAUSE_MS = 400;
	/** On the stage of the phone the first page takes this part of the width. */
	const ANTEIL = 0.74;
	/** Enlarged on a phone: the type of the PDF at 115 %. */
	const GROSS = 684;
	/** The slide of the sheet. */
	const BLATT_MS = 260;

	const frame = useFrame();

	let seiten = $state.raw<HTMLCanvasElement[]>([]);
	let fehlt = $state(false);
	let gross = $state(false);

	/** The width of a page. */
	const breite = $derived.by(() => {
		const { b } = frame.buehne;
		if (frame.pc) return Math.min(b - 96, 714);
		// A tablet held upright shows nearly that much from the start.
		return gross ? Math.max(GROSS, 1.5 * b) : b;
	});

	/** Counts the drawings, so that an older one that ends later does not replace a newer one. */
	let lauf = 0;

	/** iOS keeps the memory of a dropped canvas for a while, and the PDF needs some of it. */
	function release(pages: HTMLCanvasElement[]): void {
		for (const canvas of pages) canvas.width = canvas.height = 0;
	}

	async function draw(mine: number, breite: number, what: string): Promise<void> {
		try {
			const pages = await renderPreview(await input(), breite, () => {
				if (mine !== lauf) throw new Error('A newer preview is on its way');
				release(seiten);
			});
			pages.forEach((canvas, i) => {
				canvas.dataset.seite = String(i + 1);
				canvas.role = 'img';
				canvas.ariaLabel = `Seite ${i + 1} von ${pages.length}`;
			});
			seiten = pages;
			fehlt = false;
			fertig = what;
		} catch (error) {
			if (mine !== lauf) return;
			reportError(error);
			release(seiten);
			seiten = [];
			fehlt = true;
			fertig = what;
		}
	}

	let before = false;
	/** What the last drawing that came to its end was made for. */
	let fertig = '';
	$effect(() => {
		if (stand === null || breite <= 0) return;
		// Also ends one that is under way.
		const mine = ++lauf;
		const width = breite;
		const what = `${width} ${stand}`;
		// Held sideways the notice covers the station. Upright the pages have their size again, so often nothing is to be drawn.
		if (wartet || layout.sideways) return;
		// The pause is for typing. A first drawing that something has ended begins again at once.
		const later = fertig !== '' && gross === before;
		before = gross;
		if (what === fertig) return;
		let timer: ReturnType<typeof setTimeout> | undefined;
		if (later) {
			timer = setTimeout(() => void draw(mine, width, what), PAUSE_MS);
			return () => clearTimeout(timer);
		}
		// Drawing takes a moment: the station, or the enlarged page, stands on the screen first.
		const id = requestAnimationFrame(() => (timer = setTimeout(() => void draw(mine, width, what))));
		return () => {
			cancelAnimationFrame(id);
			clearTimeout(timer);
		};
	});

	onDestroy(() => {
		lauf++;
		release(seiten);
	});

	$effect(() => {
		frame.vorschau = {
			buehne,
			get bereit() {
				return seiten.length > 0;
			}
		};
		return () => (frame.vorschau = null);
	});

	/** The pages stand on the stage of the PC or in the sheet of the phone, never in both. */
	const alle = (box: HTMLElement) => box.replaceChildren(...seiten);

	/**
	 * The first page for the stage of the phone: a copy, because the page itself stands in the sheet. Only new pages make
	 * a new one, and another width makes new pages. On leaving, `Frame` still renders the stage for a moment after this
	 * component has ended: what follows the width would run then, with pages that are already given back.
	 */
	const erste = (canvas: HTMLCanvasElement) => {
		const [seite] = seiten;
		if (!seite) return;
		canvas.width = Math.round(ANTEIL * untrack(() => frame.buehne.b) * Math.min(devicePixelRatio, 2));
		canvas.height = Math.round((canvas.width * seite.height) / seite.width);
		const ctx = canvas.getContext('2d');
		if (ctx) {
			ctx.imageSmoothingQuality = 'high';
			ctx.drawImage(seite, 0, 0, canvas.width, canvas.height);
		}
		return () => release([canvas]);
	};

	// ---- the sheet with all pages (phone)

	let rollt: HTMLElement | undefined = $state();

	/** The part of the page the user reads stays where it is. */
	async function resize(): Promise<void> {
		const vorher = breite;
		const top = rollt?.scrollTop ?? 0;
		gross = !gross;
		await tick();
		if (rollt) rollt.scrollTop = (top * breite) / vorher;
	}
	/** The place the user reads at. A phone that turns shows a wider sheet for a moment, and the enlarged page moves over. */
	let ort = { left: 0, top: 0 };
	function onscroll(): void {
		if (rollt && !layout.sideways) ort = { left: rollt.scrollLeft, top: rollt.scrollTop };
	}
	// Upright again the sheet is back (Sheet.svelte), and so is the place.
	$effect(() => {
		if (layout.sideways) return () => rollt?.scrollTo(ort);
	});
	// The PC shows all pages on the stage, and a preview that could not be drawn has none.
	$effect(() => {
		if (sheets.top === 'vorschau' && (frame.pc || fehlt)) closeSheet('vorschau');
	});
	// Once it has slid away, the pages are small again.
	$effect(() => {
		if (sheets.top === 'vorschau' || !gross) return;
		const timer = setTimeout(() => (gross = false), BLATT_MS);
		return () => clearTimeout(timer);
	});
</script>

{#snippet buehne()}
	{@const { y, b, h } = frame.buehne}
	<!-- svelte-ignore a11y_no_noninteractive_tabindex (on the PC it rolls, also with the keyboard) -->
	<section
		class={{ pc: frame.pc }}
		aria-label="Vorschau des PDF"
		data-footage
		hidden={h <= 0}
		tabindex={frame.pc ? 0 : undefined}
		style:top="{y}px"
		style:width="{b}px"
		style:height={frame.pc ? `${h}px` : undefined}
	>
		{#if frame.pc}
			<div class="seiten" style:width="{breite}px" {@attach alle}></div>
		{:else if seiten.length}
			<!-- For the finger; „Ansehen“ in the title line is the way for the keyboard. A drag means nothing here and is no tap. -->
			<button
				type="button"
				tabindex="-1"
				aria-label="Alle Seiten ansehen"
				aria-haspopup="dialog"
				onclick={() => openSheet('vorschau')}
				{@attach drag({ onmove() {}, onend() {} })}
			>
				<canvas data-seite="1" style:width="{ANTEIL * 100}%" {@attach erste}></canvas>
			</button>
		{/if}
		<p role="status" style:height="{h}px">{fehlt ? 'Vorschau nicht möglich' : ''}</p>
	</section>
{/snippet}

<Sheet name="vorschau" title="So sieht das PDF aus">
	<div class="rollt" bind:this={rollt} {onscroll}>
		{#if !frame.pc}<div class="seiten" style:width="{breite}px" {@attach alle}></div>{/if}
	</div>
	{#snippet footer()}
		<Button onclick={resize}>{gross ? 'Kleiner' : 'Größer'}</Button>
	{/snippet}
</Sheet>

<style>
	/* On the phone down to the lower edge: the sheet covers it and may slide. */
	section {
		position: absolute;
		left: 0;
		bottom: 0;
		overflow: hidden;
		background: var(--color-footage);
		user-select: none;
	}
	section.pc {
		bottom: auto;
		overflow-y: auto;
		overscroll-behavior: contain;
		scrollbar-color: var(--color-footage-edge) transparent;
	}
	section:focus-visible {
		outline-offset: -2px;
	}
	button {
		--druck: transparent;
		position: absolute;
		inset: 0;
		width: 100%;
		border: 0;
		background: transparent;
	}
	button canvas {
		position: absolute;
		top: 14px;
		left: 50%;
		transform: translateX(-50%);
	}
	button:active canvas {
		opacity: 0.85;
	}
	.seiten > :global(canvas) {
		display: block;
		width: 100%;
	}
	section .seiten {
		margin: 20px auto;
	}
	section .seiten > :global(canvas + canvas) {
		margin-top: 20px;
	}
	p {
		position: absolute;
		inset: 0 0 auto;
		display: grid;
		place-items: center;
		margin: 0;
		pointer-events: none;
		font-size: 1rem;
		line-height: 1.3;
		color: var(--color-footage-text);
	}

	/* It fills the sheet to its edges, over the padding of its content, and leaves 8 px above the button. */
	.rollt {
		/* More than a sheet ever has: it takes the largest one, also before the pages are drawn. */
		flex: 0 1 2000px;
		min-height: 0;
		margin: -4px -16px -12px;
		overflow: auto;
		overscroll-behavior: contain;
		/* The pages keep their place when they are drawn again. */
		overflow-anchor: none;
		background: var(--color-footage);
		scrollbar-color: var(--color-footage-edge) transparent;
	}
	/* In parts of the width, so that everything grows alike and the place in the text stays. */
	.rollt .seiten > :global(canvas + canvas) {
		margin-top: 2.5%;
	}
</style>
