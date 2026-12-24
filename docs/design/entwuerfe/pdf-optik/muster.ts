/**
 * Muster-PDF für „Wie sieht das PDF aus?“ (Ticket 20). Wegwerf-Code, kein Produktionscode.
 *
 * Erzeugt das PDF eines erfundenen Reports in mehreren Varianten mit jsPDF, damit die Optik
 * nachweislich mit dem Werkzeug der App umsetzbar ist. Inhalt und Reihenfolge wie in der
 * Workshop-App: Kopf, Gesamtbild, Erklärung der Ampel, bewertete Merkmale mit Ampel, Hinweis
 * und Standbildern, Fehler in Rangfolge, Korrekturmaßnahmen.
 *
 * Aufruf: bun muster.ts   (Schriften vorher nach ./fonts, siehe README.md)
 */
import { jsPDF } from 'jspdf';
import { readFileSync, writeFileSync, mkdirSync, statSync } from 'node:fs';

// ---------------------------------------------------------------- Varianten

type Variante = {
	datei: string;
	anordnung: 'band' | 'arno';
	ampel: 'leiste' | 'feld';
	schrift: 'marke' | 'eingebaut';
	format: 'quer' | 'hoch';
};

const VARIANTEN: Variante[] = [
	// Abgenommen (2026-12-15)
	{ datei: 'abgenommen-quer', anordnung: 'band', ampel: 'feld', schrift: 'marke', format: 'quer' },
	{ datei: 'abgenommen-hoch', anordnung: 'band', ampel: 'feld', schrift: 'marke', format: 'hoch' },
	// Verworfen, zum Vergleich
	{ datei: 'verworfen-ampelleiste', anordnung: 'band', ampel: 'leiste', schrift: 'marke', format: 'quer' },
	{ datei: 'verworfen-anordnung-wie-heute', anordnung: 'arno', ampel: 'feld', schrift: 'marke', format: 'quer' },
	{ datei: 'vergleich-eingebaute-schrift', anordnung: 'band', ampel: 'feld', schrift: 'eingebaut', format: 'quer' }
];

// ---------------------------------------------------------------- Beispieldaten (erfunden)

type Ampel = 'gruen' | 'gelb' | 'orange' | 'rot';
type Merkmal = { id: string; gruppe: string; text: string; fehler: string };

const KATALOG: Merkmal[] = JSON.parse(readFileSync('katalog-ski.json', 'utf8'));

const REPORT = {
	fahrer: 'Jona Muster',
	coach: 'Sam Beispiel',
	datum: '2026-12-14',
	disziplin: 'Ski alpin',
	fahraufgabe: 'Kurzschwung im mittelsteilen Gelände',
	gesamtbild:
		'Rhythmische, flüssige Fahrt mit gutem Tempo. Die Kurven werden sauber gesteuert, im Steilen wird der Radius aber kürzer und der Druck kommt spät. Die Grundposition ist meist stabil, nur beim Kurvenwechsel geht das Gewicht nach hinten.',
	bewertung: {
		gb1: { ampel: 'gruen' },
		gb2: { ampel: 'gelb', hinweis: 'Im Flachen aus den Beinen, im Steilen setzt die Drehung im Oberkörper ein.', bilder: 1 },
		gb4: {
			ampel: 'rot',
			hinweis:
				'Beim Kurvenwechsel bleibt der Körper hinten, der Druck auf dem neuen Außenski baut sich erst in der zweiten Kurvenhälfte auf. Gut zu sehen im ersten Standbild: Die Hüfte steht hinter den Fersen.',
			bilder: 2
		},
		gb5: { ampel: 'gelb', hinweis: 'Knie gehen gut nach innen, das Becken folgt etwas spät.' },
		rgp1: { ampel: 'orange', hinweis: 'Wenig Beugung im Sprunggelenk, die Arbeit kommt fast nur aus dem Knie.', bilder: 1 },
		rgp2: {
			ampel: 'orange',
			hinweis: 'Der linke Arm fällt nach jeder Linkskurve hinter den Körper, der Stockeinsatz kommt dadurch zu spät.',
			bilder: 2
		},
		rgp4: { ampel: 'gruen' },
		ksp2: { ampel: 'rot', hinweis: 'Rücklage beim Auslösen, der Körperschwerpunkt bleibt hinter der Bindung.', bilder: 1 },
		kant1: { ampel: 'gelb' },
		dreh1: { ampel: 'gruen', hinweis: 'Saubere Drehung aus den Beinen, der Oberkörper bleibt ruhig.' },
		dreh2: { ampel: 'gelb' }
	} as Record<string, { ampel: Ampel; hinweis?: string; bilder?: number }>,
	fehler: ['gb4', 'ksp2', 'rgp2'],
	korrekturmassnahmen: [
		'Fahren mit Stöcken quer vor dem Körper: Die Hände bleiben sichtbar vor dem Bauch, beide Stöcke zeigen ins Tal.',
		'Kurzschwung mit bewusstem Vorschieben der Hüfte vor jedem Kurvenwechsel, erst im Flachen, dann im Mittelsteilen.',
		'Schuhrandfahren: Druck spürbar vorne am Schuh halten, auch in der Kurvensteuerung.',
		'Stockeinsatz laut ansagen („und jetzt“), damit er vor dem Kurvenwechsel kommt.'
	]
};

// ---------------------------------------------------------------- Gestaltung (Token aus Ticket 17)

type RGB = [number, number, number];
const hex = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;

const FARBE = {
	stark: hex('#14181c'),
	text: hex('#2a3138'),
	gedaempft: hex('#56606b'),
	leise: hex('#626c77'),
	trenner: hex('#efe6de'),
	flaeche: hex('#faf6f2'),
	flaeche2: hex('#f3ebe4'),
	kupferText: hex('#a65422'),
	weiss: hex('#ffffff')
};

const AMPEL: Record<Ampel, { name: string; fill: RGB; schrift: RGB; kante?: RGB }> = {
	gruen: { name: 'grün', fill: hex('#157f3b'), schrift: FARBE.weiss },
	gelb: { name: 'gelb', fill: hex('#ffcc00'), schrift: FARBE.stark, kante: hex('#a88600') },
	orange: { name: 'orange', fill: hex('#f5820a'), schrift: FARBE.stark, kante: hex('#a35500') },
	rot: { name: 'rot', fill: hex('#d0281c'), schrift: FARBE.weiss }
};
const STUFEN: Ampel[] = ['gruen', 'gelb', 'orange', 'rot'];
const RAENGE = ['1. Hauptfehler', '2. Fehler', '3. Fehler'];

const PT = 0.3528; // mm je Punkt
const W = 210;
const H = 297;
const M = 18; // Rand links und rechts
const OBEN = 18;
const UNTEN = 22; // Platz für den Fuß
const B = W - 2 * M;

// ---------------------------------------------------------------- Hilfen

const datumDe = (iso: string) => iso.split('-').reverse().join('.');

/** Dateiname: ASCII ohne Leerzeichen, damit Messenger und Dateisysteme ihn nicht verändern. */
function dateiname(fahrer: string, datum: string) {
	const ascii = fahrer
		.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue')
		.replace(/Ä/g, 'Ae').replace(/Ö/g, 'Oe').replace(/Ü/g, 'Ue').replace(/ß/g, 'ss')
		.normalize('NFKD').replace(/[^\w\s-]/g, '')
		.trim().replace(/[\s_]+/g, '-');
	return ['Report', ascii, datum].filter(Boolean).join('-') + '.pdf';
}

function ladeSchriften() {
	const b64 = (f: string) => readFileSync('fonts/' + f).toString('base64');
	return {
		bricolage: b64('Bricolage-SemiBold.ttf'),
		hanken: b64('Hanken-Regular.ttf'),
		hankenFett: b64('Hanken-SemiBold.ttf'),
		mono: b64('JetBrainsMono-Regular.ttf')
	};
}

function bildDaten(format: 'quer' | 'hoch') {
	const liste: { src: Uint8Array; w: number; h: number; zeit: string }[] = [];
	const zeiten = ['0:03,12', '0:04,28', '0:06,04', '0:07,16', '0:09,20', '0:11,08'];
	for (let i = 1; i <= 6; i++) {
		const src = new Uint8Array(readFileSync(`standbilder/${format}-${i}.jpg`));
		liste.push({ src, w: format === 'quer' ? 960 : 540, h: format === 'quer' ? 540 : 960, zeit: zeiten[i - 1] });
	}
	return liste;
}

// ---------------------------------------------------------------- PDF

function erstelle(v: Variante, schriften: ReturnType<typeof ladeSchriften>) {
	const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });

	// Schriftrollen: titel (Bricolage), text und textFett (Hanken), mono (JetBrains Mono)
	type Rolle = 'titel' | 'text' | 'textFett' | 'mono';
	if (v.schrift === 'marke') {
		doc.addFileToVFS('Bricolage.ttf', schriften.bricolage);
		doc.addFont('Bricolage.ttf', 'Bricolage', 'normal');
		doc.addFileToVFS('Hanken.ttf', schriften.hanken);
		doc.addFont('Hanken.ttf', 'Hanken', 'normal');
		doc.addFileToVFS('HankenFett.ttf', schriften.hankenFett);
		doc.addFont('HankenFett.ttf', 'Hanken', 'bold');
		doc.addFileToVFS('Mono.ttf', schriften.mono);
		doc.addFont('Mono.ttf', 'Mono', 'normal');
	}
	const SCHRIFT: Record<Rolle, [string, string]> =
		v.schrift === 'marke'
			? { titel: ['Bricolage', 'normal'], text: ['Hanken', 'normal'], textFett: ['Hanken', 'bold'], mono: ['Mono', 'normal'] }
			: { titel: ['helvetica', 'bold'], text: ['helvetica', 'normal'], textFett: ['helvetica', 'bold'], mono: ['courier', 'normal'] };

	const setze = (rolle: Rolle, size: number, farbe: RGB = FARBE.text) => {
		doc.setFont(...SCHRIFT[rolle]);
		doc.setFontSize(size);
		doc.setTextColor(...farbe);
		doc.setCharSpace(0);
	};
	const zeilenhoehe = (size: number, f = 1.38) => size * PT * f;
	/** Mehrzeiliger Text; gibt die Höhe zurück. Zeichnet nur, wenn zeichnen gesetzt ist. */
	const absatz = (s: string, x: number, y: number, w: number, rolle: Rolle, size: number, farbe: RGB, zeichnen: boolean, f = 1.38) => {
		setze(rolle, size, farbe);
		const zeilen: string[] = doc.splitTextToSize(s, w);
		const lh = zeilenhoehe(size, f);
		if (zeichnen) zeilen.forEach((z, i) => doc.text(z, x, y + size * PT * 0.8 + i * lh));
		return zeilen.length * lh;
	};
	const label = (s: string, x: number, y: number, farbe: RGB = FARBE.leise, opt: { align?: 'right' } = {}) => {
		setze('mono', 7.5, farbe);
		doc.setCharSpace(0.25);
		doc.text(s.toUpperCase(), x, y, opt);
		doc.setCharSpace(0);
	};
	const linie = (y: number, farbe: RGB = FARBE.trenner, w = 0.25) => {
		doc.setDrawColor(...farbe);
		doc.setLineWidth(w);
		doc.line(M, y, W - M, y);
	};

	let y = OBEN;
	const neueSeite = () => {
		doc.addPage();
		y = OBEN;
	};
	const platz = (h: number) => {
		if (y + h > H - UNTEN) neueSeite();
	};

	// ---- Ampel: Leiste (vier Felder, gewähltes gefüllt) oder Feld (nur die gewählte Stufe)
	const ZELLE = 13.5;
	const LUECKE = 1;
	const AMPEL_H = 7.5;
	const leisteBreite = 4 * ZELLE + 3 * LUECKE;
	const ampelBreite = (art: 'leiste' | 'feld') => (art === 'leiste' ? leisteBreite : 24);
	const ampelZelle = (stufe: Ampel, x: number, y0: number, w: number, h: number, gewaehlt: boolean, size = 8) => {
		const a = AMPEL[stufe];
		if (gewaehlt) {
			doc.setFillColor(...a.fill);
			if (a.kante) {
				doc.setDrawColor(...a.kante);
				doc.setLineWidth(0.3);
				doc.rect(x, y0, w, h, 'FD');
			} else doc.rect(x, y0, w, h, 'F');
			setze('textFett', size, a.schrift);
			doc.text(a.name, x + w / 2, y0 + h / 2 + size * PT * 0.35, { align: 'center' });
		} else {
			doc.setFillColor(...FARBE.flaeche2);
			doc.rect(x, y0, w, h, 'F');
		}
	};
	const ampel = (stufe: Ampel, xRechts: number, y0: number, art: 'leiste' | 'feld') => {
		if (art === 'feld') {
			ampelZelle(stufe, xRechts - 24, y0, 24, AMPEL_H, true, 9);
			return;
		}
		STUFEN.forEach((s, i) => ampelZelle(s, xRechts - leisteBreite + i * (ZELLE + LUECKE), y0, ZELLE, AMPEL_H, s === stufe));
	};

	// ---- Kopf
	setze('titel', 9.5, FARBE.kupferText);
	doc.text('Coachreport', M, y + 3);
	label(datumDe(REPORT.datum), W - M, y + 3, FARBE.leise, { align: 'right' });
	y += 12;
	const titel = REPORT.fahrer ? 'Report für ' + REPORT.fahrer : 'Report';
	setze('titel', 24, FARBE.stark);
	doc.text(titel, M, y + 24 * PT * 0.8);
	y += 24 * PT * 1.15 + 5;

	const angaben: [string, string][] = [
		['Fahraufgabe', REPORT.fahraufgabe],
		['Disziplin', REPORT.disziplin],
		['Datum', datumDe(REPORT.datum)],
		['Coach', REPORT.coach]
	];
	const spalten = [0, 78, 112, 140];
	const breiten = [74, 30, 26, B - 140];
	let angabenH = 0;
	angaben.forEach(([l, wert], i) => {
		label(l, M + spalten[i], y + 2.5);
		angabenH = Math.max(angabenH, absatz(wert, M + spalten[i], y + 4.5, breiten[i], 'text', 10.5, FARBE.stark, true, 1.3));
	});
	y += 4.5 + angabenH + 5;
	linie(y, FARBE.trenner, 0.3);
	y += 8;

	// ---- Gesamtbild
	const abschnitt = (name: string, folgeH: number) => {
		platz(10 + folgeH);
		setze('titel', 14, FARBE.stark);
		doc.text(name, M, y + 14 * PT * 0.8);
		y += 14 * PT + 4;
	};
	if (REPORT.gesamtbild) {
		// Ohne eigene Überschrift, wie in der Workshop-App (entschieden 2026-12-15).
		y += absatz(REPORT.gesamtbild, M, y, B, 'text', 11, FARBE.text, true);
		y += 8;
	}

	// ---- Erklärung der Ampel mit Legende
	{
		const erkl =
			'Ampelsystem (grün, gelb, orange, rot) zur groben Einschätzung der Merkmale. Aufgeführt sind nur bewertete Merkmale. Hinweise konkretisieren die Einschätzung bei roter, oranger und ggf. gelber Markierung.';
		const breiteText = B - leisteBreite - 8;
		const h = absatz(erkl, M, y, breiteText, 'text', 9, FARBE.gedaempft, false);
		platz(Math.max(h, AMPEL_H) + 10);
		doc.setFillColor(...FARBE.flaeche);
		doc.rect(M, y, B, Math.max(h, AMPEL_H) + 8, 'F');
		absatz(erkl, M + 4, y + 4, breiteText - 4, 'text', 9, FARBE.gedaempft, true);
		STUFEN.forEach((s, i) => ampelZelle(s, W - M - 4 - leisteBreite + i * (ZELLE + LUECKE), y + 4, ZELLE, AMPEL_H, true));
		y += Math.max(h, AMPEL_H) + 8 + 10;
	}

	// ---- Merkmale
	const bilder = bildDaten(v.format);
	let bildIndex = 0;
	const bewertet = KATALOG.filter((m) => REPORT.bewertung[m.id]);
	const bilderVon = new Map(
		bewertet.map((m) => {
			const n = REPORT.bewertung[m.id].bilder ?? 0;
			const zu = bilder.slice(bildIndex, bildIndex + n);
			bildIndex = (bildIndex + n) % bilder.length;
			return [m.id, zu];
		})
	);
	const bildZeichnen = (b: (typeof bilder)[number], x: number, y0: number, w: number, h: number, zeichnen: boolean) => {
		if (zeichnen) {
			doc.addImage(b.src, 'JPEG', x, y0, w, h, `bild-${b.zeit}`, 'NONE');
		}
		return h + 3;
	};

	/** Merkmalsblock. Gibt die Höhe zurück, zeichnet nur bei zeichnen. */
	const blockBand = (m: Merkmal, y0: number, zeichnen: boolean) => {
		const b = REPORT.bewertung[m.id];
		const zu = bilderVon.get(m.id)!;
		const aw = ampelBreite(v.ampel);
		let yy = y0;
		const th = absatz(m.text, M, yy, B - aw - 8, 'textFett', 11, FARBE.stark, zeichnen, 1.32);
		if (zeichnen) ampel(b.ampel, W - M, yy - 0.6, v.ampel);
		yy += Math.max(th, AMPEL_H) + 3;
		if (v.format === 'quer' || !zu.length) {
			if (b.hinweis) yy += absatz(b.hinweis, M, yy, B - aw - 8, 'text', 10.5, FARBE.text, zeichnen) + 3;
			if (zu.length) {
				const bw = (B - 4) / 2;
				const bh = (bw * 9) / 16;
				let hmax = 0;
				zu.forEach((bild, i) => (hmax = Math.max(hmax, bildZeichnen(bild, M + i * (bw + 4), yy + 1, bw, bh, zeichnen))));
				yy += hmax + 1;
			}
		} else {
			// Hochformat: Standbilder links, Hinweis rechts daneben
			const bw = 40;
			const bh = (bw * 16) / 9;
			let hmax = 0;
			zu.forEach((bild, i) => (hmax = Math.max(hmax, bildZeichnen(bild, M + i * (bw + 3), yy + 1, bw, bh, zeichnen))));
			const belegt = zu.length * bw + (zu.length - 1) * 3 + 6;
			const hh = b.hinweis ? absatz(b.hinweis, M + belegt, yy, B - belegt, 'text', 10.5, FARBE.text, zeichnen) : 0;
			yy += Math.max(hmax + 1, hh + 3);
		}
		return yy - y0;
	};

	/** Anordnung der Workshop-App: Merkmal links, Ampelfeld rechts, darunter Standbild links und Hinweis rechts. */
	const blockArno = (m: Merkmal, y0: number, zeichnen: boolean) => {
		const b = REPORT.bewertung[m.id];
		const zu = bilderVon.get(m.id)!;
		const G = 5;
		const SP = (B - G) / 2;
		let yy = y0;
		const th = absatz(m.text, M, yy, SP, 'textFett', 11, FARBE.stark, zeichnen, 1.32);
		if (zeichnen) {
			const a = AMPEL[b.ampel];
			doc.setFillColor(...a.fill);
			if (a.kante) {
				doc.setDrawColor(...a.kante);
				doc.setLineWidth(0.3);
				doc.rect(M + SP + G, yy - 0.6, SP, AMPEL_H, 'FD');
			} else doc.rect(M + SP + G, yy - 0.6, SP, AMPEL_H, 'F');
			setze('textFett', 9, a.schrift);
			doc.text(a.name, M + SP + G + 3, yy - 0.6 + AMPEL_H / 2 + 9 * PT * 0.35);
		}
		yy += Math.max(th, AMPEL_H) + 3;
		const [erstes, zweites] = zu;
		const mass = (bild: (typeof bilder)[number]) => {
			const f = Math.min(SP / bild.w, 70 / bild.h);
			return { w: bild.w * f, h: bild.h * f };
		};
		let zeileH = 0;
		if (erstes) {
			const mm = mass(erstes);
			zeileH = bildZeichnen(erstes, M, yy, mm.w, mm.h, zeichnen);
		}
		if (b.hinweis) {
			const hx = erstes ? M + SP + G : M;
			const hw = erstes ? SP : B;
			const hh = absatz(b.hinweis, hx + 3, yy + 3, hw - 6, 'text', 10.5, FARBE.text, false) + 6;
			if (zeichnen) {
				doc.setFillColor(...FARBE.flaeche);
				doc.rect(hx, yy, hw, hh, 'F');
				absatz(b.hinweis, hx + 3, yy + 3, hw - 6, 'text', 10.5, FARBE.text, true);
			}
			zeileH = Math.max(zeileH, hh);
		}
		yy += zeileH;
		if (zweites) {
			const mm = mass(zweites);
			yy += 2 + bildZeichnen(zweites, M, yy + 2, mm.w, mm.h, zeichnen);
		}
		return yy - y0;
	};

	const block = v.anordnung === 'band' ? blockBand : blockArno;
	const gruppen = [...new Set(bewertet.map((m) => m.gruppe))];
	for (const gruppe of gruppen) {
		const liste = bewertet.filter((m) => m.gruppe === gruppe);
		const kopfH = 9;
		// Gruppenkopf nie allein am Seitenende: er bleibt beim ersten Merkmal.
		platz(kopfH + block(liste[0], 0, false));
		label(gruppe, M, y + 3);
		linie(y + 5.2, FARBE.stark, 0.3);
		y += kopfH;
		liste.forEach((m, i) => {
			const h = block(m, 0, false);
			if (y + h > H - UNTEN) neueSeite();
			block(m, y, true);
			y += h;
			if (i < liste.length - 1) {
				linie(y + 3);
				y += 7;
			}
		});
		y += 10;
	}

	// ---- Fehler in Rangfolge
	const fehler = REPORT.fehler.map((id, n) => [RAENGE[n], KATALOG.find((m) => m.id === id)!.fehler] as const);
	if (fehler.length) {
		const zeile = (t: string, zeichnen: boolean) => absatz(t, M + 36, y, B - 36, 'text', 10.5, FARBE.text, zeichnen);
		abschnitt('Fehler', zeile(fehler[0][1], false));
		fehler.forEach(([rang, t], i) => {
			const h = zeile(t, false);
			platz(h + 3);
			setze('textFett', 10.5, i === 0 ? FARBE.stark : FARBE.text);
			doc.text(rang, M, y + 10.5 * PT * 0.8);
			zeile(t, true);
			y += h + 3;
		});
		y += 7;
	}

	// ---- Korrekturmaßnahmen
	const massnahmen = REPORT.korrekturmassnahmen.filter((s) => s.trim());
	if (massnahmen.length) {
		const zeile = (t: string, zeichnen: boolean) => absatz(t, M + 8, y, B - 8, 'text', 10.5, FARBE.text, zeichnen);
		abschnitt('Korrekturmaßnahmen', zeile(massnahmen[0], false));
		massnahmen.forEach((t, i) => {
			const h = zeile(t, false);
			platz(h + 3);
			setze('mono', 10, FARBE.leise);
			doc.text(`${i + 1}`, M, y + 10.5 * PT * 0.8);
			zeile(t, true);
			y += h + 3;
		});
		y += 6;
	}

	// ---- Quelle des Katalogs (CC BY verlangt die Namensnennung, wo Merkmalstexte weitergegeben werden)
	platz(12);
	linie(y, FARBE.trenner);
	y += 5;
	absatz(
		// Platzhalter: Name, Version und Lizenz kommen aus den Angaben der Katalogdatei.
		'Merkmale aus dem Katalog von Arno Krombholz (Version 1), lizenziert unter CC BY-NC-SA 4.0, creativecommons.org/licenses/by-nc-sa/4.0',
		M, y, B, 'text', 8, FARBE.leise, true
	);

	// ---- Fuß auf jeder Seite
	const seiten = doc.getNumberOfPages();
	for (let s = 1; s <= seiten; s++) {
		doc.setPage(s);
		const fy = H - 12;
		linie(fy - 4.5, FARBE.trenner);
		setze('titel', 8.5, FARBE.kupferText);
		doc.text('Coachreport', M, fy);
		const marke = doc.getTextWidth('Coachreport');
		label('  ·  coachreport.3k-digital.de', M + marke, fy);
		const rechts = `${REPORT.fahrer} · ${datumDe(REPORT.datum)} · Seite ${s} von ${seiten}`;
		setze('mono', 7.5, FARBE.leise);
		doc.text(rechts, W - M, fy, { align: 'right' });
	}

	doc.setProperties({
		title: `Report für ${REPORT.fahrer}, ${datumDe(REPORT.datum)}`,
		subject: `${REPORT.fahraufgabe} (${REPORT.disziplin})`,
		author: REPORT.coach,
		creator: 'Coachreport (coachreport.3k-digital.de)'
	});
	doc.setLanguage('de-DE');
	return doc;
}

// ---------------------------------------------------------------- Lauf

mkdirSync('muster', { recursive: true });
const t0 = performance.now();
const schriften = ladeSchriften();
const tSchrift = performance.now() - t0;
const zeilen: string[] = [];
for (const v of VARIANTEN) {
	const t = performance.now();
	const doc = erstelle(v, schriften);
	const daten = Buffer.from(doc.output('arraybuffer'));
	const ms = performance.now() - t;
	const pfad = `muster/${v.datei}.pdf`;
	writeFileSync(pfad, daten);
	zeilen.push(`${v.datei}\t${doc.getNumberOfPages()} Seiten\t${Math.round(statSync(pfad).size / 1024)} KB\t${Math.round(ms)} ms`);
}
console.log(`Schriften laden: ${Math.round(tSchrift)} ms`);
console.log(zeilen.join('\n'));
console.log('Dateiname im Produkt:', dateiname(REPORT.fahrer, REPORT.datum));
