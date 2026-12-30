<script lang="ts">
	import { onDestroy, tick, untrack } from 'svelte';
	import { feelDone } from '#lib/app/haptics.svelte.ts';
	import { closeSheet, openSheet, sheets } from '#lib/app/nav.svelte.ts';
	import { app } from '#lib/app/startup.svelte.ts';
	import { LIMITS } from '#lib/format/limits.ts';
	import type { StillRecord } from '#lib/format/types.ts';
	import { current } from '#lib/report/current.svelte.ts';
	import { useFrame } from '#lib/report/frame.svelte.ts';
	import { formatZeit } from '#lib/report/route.ts';
	import { selected } from '#lib/rules.ts';
	import { broadcast } from '#lib/storage/channel.ts';
	import { addStill, deleteStill, listStills, replaceStill } from '#lib/storage/stills.ts';
	import Button from '#lib/ui/Button.svelte';
	import FeatureRow from '#lib/ui/FeatureRow.svelte';
	import { focusStation } from '#lib/ui/focus.ts';
	import Message from '#lib/ui/Message.svelte';
	import RatingColumn from '#lib/ui/RatingColumn.svelte';
	import RatingInput from '#lib/ui/RatingInput.svelte';
	import Sheet from '#lib/ui/Sheet.svelte';
	import StillEditor from '#lib/ui/StillEditor.svelte';
	import StillThumbs from '#lib/ui/StillThumbs.svelte';
	import { canJumpTo } from '#lib/video/frame.ts';
	import { canCapture, encodeSource, encodeStill, frameOf, releaseFrame, takeFrame, UNBEARBEITET, type Bearbeitung, type Frame } from '#lib/video/still.ts';

	// „Bewerten“ (spec 2, 6.1 and 6.3; spec 1, 5.5): the input of one feature at a time. The frame knows which one,
	// because it stays through the other stations; on the phone the traffic light and the short title belong to it too.

	const frame = useFrame();
	const { player } = frame;
	const report = $derived(frame.report);
	const list = $derived(report ? selected(report) : []);
	const merkmal = $derived(list[frame.index]);
	const nameOf = (n: number) => `Merkmal ${n + 1} von ${list.length}`;

	function saveNow(): void {
		current.session?.flush().catch(reportError);
	}

	// ---- Stills (spec 5.5).

	// Read again with every change of the stored report: another window may take or remove some (spec 4.8).
	let stills = $state.raw<StillRecord[]>([]);
	$effect(() => {
		const db = app.db;
		void current.stored;
		if (!db) return;
		listStills(db, frame.id).then(
			(found) => (stills = found),
			() => {}
		);
	});

	const stillsOf = (id: string) => stills.filter((s) => s.merkmal === id).sort((a, b) => a.zeit - b.zeit);
	const own = $derived(merkmal ? stillsOf(merkmal.id) : []);
	const hidden = $derived(stills.filter((s) => !list.some((m) => m.id === s.merkmal)).length);
	const check = $derived(canCapture({ amMerkmal: own.length, imReport: stills.length, verborgen: hidden }));
	const VOLL = 'Der Report ist voll: 50 Standbilder. Lösche zuerst ein anderes Standbild.';
	const reportFull = $derived(
		!check.ok && check.grund === 'report-voll'
			? VOLL +
					(hidden === 1 ? ' 1 davon gehört zu einem abgewählten Merkmal.' : hidden > 1 ? ` ${hidden} davon gehören zu abgewählten Merkmalen.` : '')
			: null
	);

	/** Why the last still was not taken or shown; it stays until the next action on the stills or another feature. */
	let note = $state<'merkmal-voll' | 'voll' | 'kein-bild' | 'zu-klein' | 'fehler' | 'stelle' | 'oeffnen' | null>(null);
	/** What a screen reader hears of a still, also while the sheet is small. A region that comes with its text would not be read out. */
	let ansage = $state('');
	/** The same on a phone held sideways, where the sheet is out of sight: it stands in the lower bar for a moment (spec 2, 6.4). */
	let kurz = $state<string | null>(null);
	const KURZ_MS = 4000;
	let ausblenden: ReturnType<typeof setTimeout> | undefined;
	const NICHT = 'Das Standbild wurde nicht übernommen.';
	const SAETZE: Partial<Record<NonNullable<typeof note>, string>> = {
		'merkmal-voll': 'Höchstens zwei Standbilder. Entferne zuerst eines.',
		stelle: 'Diese Stelle gibt es im jetzigen Video nicht.',
		oeffnen: 'Das Standbild ließ sich nicht öffnen. Versuche es noch einmal.'
	};
	const satz = $derived(note && SAETZE[note]);
	/** A message in one sentence or two, without its button. */
	const KURZ: Partial<Record<NonNullable<typeof note>, string>> = {
		...SAETZE,
		voll: `${NICHT} Der Speicher dieses Geräts ist voll.`,
		'kein-bild': `${NICHT} Versuche es noch einmal.`,
		'zu-klein': `${NICHT} Das Video ist dafür zu klein.`,
		fehler: 'Das Standbild ließ sich nicht speichern. Versuche es noch einmal.'
	};
	let taking = $state(false);
	/** The place of the stills at the current feature, their messages first. */
	let platz: HTMLElement | undefined = $state();

	// A note about a still belongs to the feature it came from.
	$effect.pre(() => {
		void frame.merkmal;
		vergiss();
	});

	function vergiss(): void {
		note = null;
		ansage = '';
		clearTimeout(ausblenden);
		kurz = null;
	}
	onDestroy(() => clearTimeout(ausblenden));

	/** The messages stand in the sheet, so it opens for them (spec 2, 6.3). Without a `neu` the report is full. */
	async function melde(neu: typeof note): Promise<void> {
		vergiss();
		note = neu;
		if (frame.quer) {
			kurz = (neu ? KURZ[neu] : VOLL) ?? null;
			ausblenden = setTimeout(() => (kurz = null), KURZ_MS);
		}
		frame.zeigeBlatt();
		await tick();
		ansage = (frame.quer ? kurz : neu ? satz : reportFull) ?? '';
		// The message last: it counts where both do not fit.
		for (const el of [platz, platz?.firstElementChild]) el?.scrollIntoView({ block: 'nearest' });
	}

	const isQuota = (error: unknown) => (error as { name?: string } | null)?.name === 'QuotaExceededError';
	/** „Dasselbe Bild“: the same place to a hundredth of a second, as the time bar shows it. */
	const sameTime = (a: number, b: number) => Math.round(a * 100) === Math.round(b * 100);

	/**
	 * A change of the report like any input: „geändert“ and the counter rise (spec 4.2). Not of another one that the user
	 * has opened meanwhile.
	 */
	function stillsChanged(): void {
		if (current.id === frame.id) current.session?.stillsChanged();
		broadcast({ kind: 'reports-geaendert' });
	}

	/** What the editor works on: a new still, or one that the report has (`alt`). */
	type Arbeit = {
		bild: Frame;
		merkmal: string;
		alt: StillRecord | null;
		/** The whole frame as it is stored, if it is. */
		quelle: Blob | null;
		anfang: Bearbeitung;
		/** Tells it from other work. */
		schluessel: string;
	};
	let offen = $state.raw<Arbeit | null>(null);
	let bearbeitung = $state.raw<Bearbeitung>(UNBEARBEITET);
	let speichert = $state(false);
	/** What was left in the editor without „Übernehmen“: Back is quickly touched, and the same picture goes on there. */
	let liegen: { schluessel: string; bearbeitung: Bearbeitung } | null = null;
	/** The slide of the sheet: until then the frame is still on the screen. */
	const BOGEN_MS = 300;
	let raeumen: ReturnType<typeof setTimeout> | undefined;

	async function oeffne(arbeit: Arbeit): Promise<void> {
		player.video?.pause();
		raeumeWeg();
		bearbeitung = liegen?.schluessel === arbeit.schluessel ? liegen.bearbeitung : arbeit.anfang;
		offen = arbeit;
		await openSheet('standbild');
		// The user went somewhere else meanwhile.
		if (!sheets.has('standbild')) raeumeWeg();
	}

	/** „Standbild“ takes the frame and opens the editor; the report gets the still with „Übernehmen“. */
	async function takeStill(): Promise<void> {
		const merkmalId = merkmal?.id;
		if (!app.db || !player.video || !merkmalId || frame.nurLesen || taking) return;
		// On the PC the button is blocked, on the phone it says why (spec 2, 6.3).
		if (!check.ok) return frame.pc ? undefined : melde(check.grund === 'merkmal-voll' ? 'merkmal-voll' : null);
		taking = true;
		vergiss();
		try {
			const taken = await takeFrame(player.video);
			if (!taken.ok) return void melde(taken.grund);
			const { zeit } = taken.frame;
			if (stillsOf(merkmalId).some((s) => sameTime(s.zeit, zeit))) {
				releaseFrame(taken.frame);
				ansage = 'Dieses Bild ist schon übernommen.';
				return;
			}
			const schluessel = `${merkmalId} ${Math.round(zeit * 100)}`;
			await oeffne({ bild: taken.frame, merkmal: merkmalId, alt: null, quelle: null, anfang: UNBEARBEITET, schluessel });
		} catch {
			void melde('fehler');
		} finally {
			taking = false;
		}
	}

	/** A still that came without its frame, from a report file or an older version, is edited as it is. */
	async function editStill(alt: StillRecord): Promise<void> {
		if (!app.db || frame.nurLesen || taking) return;
		taking = true;
		vergiss();
		try {
			const quelle = alt.quelle?.bild ?? alt.jpeg;
			const bild = await frameOf(quelle, alt.zeit);
			await oeffne({ bild, merkmal: alt.merkmal, alt, quelle, anfang: alt.quelle?.bearbeitung ?? UNBEARBEITET, schluessel: alt.kennung });
		} catch {
			void melde('oeffnen');
		} finally {
			taking = false;
		}
	}

	function raeumeWeg(): void {
		clearTimeout(raeumen);
		if (offen) releaseFrame(offen.bild);
		offen = null;
	}
	onDestroy(raeumeWeg);

	let bogenOffen = false;
	$effect(() => {
		const jetzt = sheets.has('standbild');
		// Forward leads here again, but the frame is gone.
		if (sheets.top === 'standbild' && !offen) return closeSheet('standbild');
		if (jetzt === bogenOffen) return;
		bogenOffen = jetzt;
		if (jetzt) return;
		untrack(() => {
			if (offen) liegen = { schluessel: offen.schluessel, bearbeitung };
			raeumen = setTimeout(raeumeWeg, BOGEN_MS);
		});
	});

	/**
	 * Without the whole frame where there is no room for both: the still counts more than editing it again, and it is much
	 * smaller. Resolves with what was stored; `still` itself stays whole, for another try.
	 */
	async function store(still: StillRecord, speichere: (still: StillRecord) => Promise<void>): Promise<StillRecord> {
		try {
			await speichere(still);
			return still;
		} catch (error) {
			if (!isQuota(error) || !still.quelle) throw error;
			const { quelle: _bild, ...klein } = still;
			await speichere(klein);
			return klein;
		}
	}

	async function uebernimm(): Promise<void> {
		const db = app.db;
		if (!db || !offen || speichert) return;
		const { bild, merkmal: merkmalId, alt, anfang, quelle } = offen;
		const stand = bearbeitung;
		if (frame.nurLesen || (alt && stand === anfang)) return closeSheet('standbild');
		speichert = true;
		let neu: typeof note = null;
		try {
			// Both at once: on the way to another report the frame is given back while they are still being made.
			const [capture, ganz] = await Promise.all([encodeStill(bild, stand), quelle ?? encodeSource(bild)]);
			if (!capture.ok) {
				neu = capture.grund;
				return;
			}
			const { still } = capture;
			const record: StillRecord = {
				reportKennung: frame.id,
				kennung: crypto.randomUUID(),
				merkmal: merkmalId,
				zeit: still.zeit,
				breite: still.breite,
				hoehe: still.hoehe,
				jpeg: still.blob
			};
			if (ganz) record.quelle = { bild: ganz, bearbeitung: stand };
			const gespeichert = await store(record, (s) => (alt ? replaceStill(db, alt.kennung, s) : addStill(db, s)));
			stills = [...stills.filter((s) => s.kennung !== alt?.kennung), gespeichert];
			feelDone();
			ansage = alt ? 'Standbild geändert' : `Standbild ${stillsOf(merkmalId).length} von ${LIMITS.standbilderJeMerkmal} übernommen`;
			stillsChanged();
		} catch (error) {
			neu = isQuota(error) ? 'voll' : 'fehler';
		} finally {
			speichert = false;
			closeSheet('standbild');
			// The messages stand in the station, and the work is not lost: the same frame goes on where it was.
			if (neu) void melde(neu);
		}
	}

	/**
	 * What an action in this station changes. A jump, playing and a look into the editor change nothing, and neither does
	 * the order in which the stills are read.
	 */
	const bestand = $derived(
		JSON.stringify([frame.merkmal, frame.nurLesen, report?.disziplin, report?.auswahl, report?.bewertungen, stills.map((s) => s.kennung).sort()])
	);
	/** The stills removed. They can be brought back until something else changes: another removal is no such change. */
	let entfernt = $state.raw<StillRecord[]>([]);
	/** What the station held after the last removal or return. */
	let gilt = '';
	let holt = false;
	$effect(() => {
		if (entfernt.length && gilt !== bestand) entfernt = [];
	});

	/** On their way out: until the storage has answered, a second tap finds the same button. */
	const gehen = new Set<string>();
	async function removeStill(still: StillRecord): Promise<void> {
		const db = app.db;
		if (!db || frame.nurLesen || gehen.has(still.kennung)) return;
		gehen.add(still.kennung);
		vergiss();
		try {
			await deleteStill(db, still.reportKennung, still.kennung);
			stills = stills.filter((s) => s.kennung !== still.kennung);
			entfernt = [...entfernt, still];
			gilt = bestand;
			ansage = `Standbild ${formatZeit(still.zeit)} entfernt.`;
			stillsChanged();
		} catch {
			void melde('fehler');
		} finally {
			gehen.delete(still.kennung);
		}
	}

	async function undoRemoval(still: StillRecord): Promise<void> {
		const db = app.db;
		if (!db || !entfernt.includes(still) || frame.nurLesen || holt) return;
		holt = true;
		vergiss();
		try {
			const gespeichert = await store(still, (s) => addStill(db, s));
			stills = [...stills, gespeichert];
			entfernt = entfernt.filter((s) => s !== still);
			gilt = bestand;
			stillsChanged();
		} catch (error) {
			void melde(isQuota(error) ? 'voll' : 'fehler');
		} finally {
			holt = false;
		}
	}

	function jump(still: StillRecord): void {
		if (!player.video) return;
		if (!canJumpTo(still.zeit, player.duration)) return void melde('stelle');
		vergiss();
		player.seekTo(still.zeit, true);
	}

	/** The window of the sheet on the phone. */
	let fenster: HTMLElement | undefined = $state();
	const zu = $derived(frame.faltbar && !frame.gross);
	// Folded away it takes no focus, and the one inside would fall to the page.
	$effect(() => {
		const active = document.activeElement;
		if (!zu || !(active instanceof HTMLElement) || !fenster?.contains(active)) return;
		active.blur();
		focusStation();
	});

	/** „H“ (spec 2, 7.5). On the phone the sheet opens for it. */
	async function schreibe(): Promise<void> {
		frame.zeigeBlatt();
		await tick();
		platz?.closest('section')?.querySelector('textarea')?.focus();
	}

	$effect(() => {
		if (!merkmal) return;
		frame.schreibe = schreibe;
		frame.standbild = {
			take: takeStill,
			get anzahl() {
				return own.length;
			},
			get gesperrt() {
				return (frame.pc && !check.ok) || taking;
			},
			get grund() {
				return reportFull ? 'standbild-voll' : undefined;
			},
			get marken() {
				return own.map((s) => s.zeit);
			},
			get meldung() {
				return kurz;
			}
		};
		return () => (frame.standbild = frame.schreibe = null);
	});
	$effect(() => {
		frame.bogen = editor;
		return () => (frame.bogen = null);
	});
</script>

{#snippet meldungen()}
	<div class="meldungen">
		{#if satz}
			<!-- A screen reader hears it from `ansage`. -->
			<Message art={note === 'oeffnen' ? 'fehler' : 'info'} still><p>{satz}</p></Message>
		{:else if note === 'voll'}
			<Message art="fehler">
				<p><strong>Das Standbild wurde nicht übernommen.</strong> Der Speicher dieses Geräts ist voll.</p>
				<Button variant="leise" onclick={() => openSheet('speicher')}>Speicher freigeben</Button>
			</Message>
		{:else if note === 'kein-bild'}
			<Message art="warnung"><p><strong>Das Standbild wurde nicht übernommen.</strong> Das Video hat kein Bild gezeigt. Versuche es noch einmal.</p></Message>
		{:else if note === 'zu-klein'}
			<Message art="warnung"><p><strong>Das Standbild wurde nicht übernommen.</strong> Das Video ist dafür zu klein.</p></Message>
		{:else if note === 'fehler'}
			<Message art="fehler"><p>Das Standbild ließ sich nicht speichern. Versuche es noch einmal.</p></Message>
		{/if}
		{#if reportFull && player.src}<div id="standbild-voll"><Message art="info" still><p>{reportFull}</p></Message></div>{/if}
	</div>
{/snippet}

{#snippet eingabe(id: string | null, jetzt: boolean)}
	{@const n = list.findIndex((m) => m.id === id)}
	{#if report && id && n >= 0}
		<RatingInput
			fassung={list[n].fassungen[report.disziplin]}
			hinweis={report.bewertungen.find((b) => b.merkmal === id)?.hinweis ?? ''}
			onhinweis={(value) => current.session?.edit(`hinweis:${id}`, value)}
			onfocusin={() => frame.holeZurueck(id)}
			onblur={saveNow}
		>
			{#if frame.pc && frame.feld}<p class="ruhen">Die Tasten fürs Video ruhen, solange du schreibst. Esc verlässt das Feld.</p>{/if}
			<div {@attach jetzt && ((el) => void (platz = el))}>
				{#if jetzt}{@render meldungen()}{/if}
				<StillThumbs
					stills={stillsOf(id)}
					video={!player.src ? null : player.hoehe > player.breite ? 'hoch' : 'quer'}
					onjump={jump}
					onedit={frame.nurLesen ? undefined : (still) => void editStill(still)}
					onremove={frame.nurLesen ? undefined : removeStill}
					entfernt={entfernt.filter((s) => s.merkmal === id)}
					onundo={undoRemoval}
				/>
			</div>
		</RatingInput>
	{/if}
{/snippet}

{#snippet editor()}
	<Sheet name="standbild" title="Standbild" voll busy={speichert}>
		{#key offen}{#if offen}<StillEditor bild={offen.bild.bild} bind:bearbeitung busy={speichert} onfertig={uebernimm} />{/if}{/key}
	</Sheet>
{/snippet}

{#if report && merkmal && frame.pc}
	<RatingColumn name={nameOf(frame.index)} gruppe={merkmal.gruppe}>
		{#key merkmal.id}{@render eingabe(merkmal.id, true)}{/key}
	</RatingColumn>
{:else if merkmal}
	<div class="fenster" bind:this={fenster} inert={zu}>
		<FeatureRow>
			{#snippet children(id, jetzt)}
				<section aria-label={nameOf(list.findIndex((m) => m.id === id))}>{@render eingabe(id, jetzt)}</section>
			{/snippet}
		</FeatureRow>
	</div>
{:else if report}
	<!-- Only reports of version 1.0 and report files come without a feature (spec 2, 8.2). -->
	<section class="teil" aria-label="Merkmale">
		{#if frame.pc}<p class="keine">Noch keine Merkmale gewählt.</p>{/if}
		{#if !frame.nurLesen}<Button variant="leise" full aria-haspopup="dialog" onclick={() => openSheet('auswahl')}>Merkmale wählen</Button>{/if}
	</section>
{/if}
<p class="sr" role="status">{ansage}</p>

<style>
	/* Its height is the one of the station in the sheet (Panel.svelte). */
	.fenster {
		position: absolute;
		inset: 0;
		overflow: clip;
	}
	.fenster section {
		height: 100%;
	}
	.keine {
		margin: 0;
	}
	.ruhen {
		margin: 8px 0 0;
		font-size: 0.875rem;
		line-height: 1.4;
		color: var(--color-text-muted);
	}
	.meldungen > :global(*) {
		margin: 10px 0 0;
	}
</style>
