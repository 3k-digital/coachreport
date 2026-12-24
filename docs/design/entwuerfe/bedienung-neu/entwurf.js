// Throwaway draft „Bedienung neu“: the stage, the rating and all gestures. No production code.
// daten.js holds the data, seiten.js the other pages and the sheets.
'use strict';

const $ = (id) => document.getElementById(id);
const klemme = (wert, von, bis) => Math.min(bis, Math.max(von, wert));
const zeichen = (name) => `<svg class="ic"><use href="#i-${name}"/></svg>`;
const sicher = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const komma = (zahl, stellen) => zahl.toFixed(stellen).replace('.', ',');
const zeitText = (t) => (t < 60 ? komma(t, 2) : `${Math.floor(t / 60)}:${komma(t % 60, 2).padStart(5, '0')}`);
const RUHE = matchMedia('(prefers-reduced-motion: reduce)');
const DUNKEL = matchMedia('(prefers-color-scheme: dark)');

const schirm = $('schirm');
const app = $('app');
const video = $('video');
const buehne = $('buehne');
const ampel = $('ampel');
const blatt = $('blatt');
const felder = [...ampel.children];
const frage = new URLSearchParams(location.search);
const merke = (name, vorgabe) => frage.get(name) ?? localStorage.getItem(`entwurf-${name}`) ?? vorgabe;

let reports = [];
let report = null;
let stand = [];
let jetzt = 0;
/** 'start' or one of the four stations. */
let station = 'start';
/** 'hand' (phone upright), 'quer' (phone on its side, rating only), 'pc'. Follows the size of the window. */
let layout = 'hand';
let gross = false;
let auto = merke('auto', 'an') === 'an';
let fassungOffen = false;
let nurLesen = false;
let langerTitel = false;

const kurzVon = (i) => (langerTitel && i === 5 ? LAENGSTER : MERKMALE[i][0]);
const gruppeVon = (i) => {
	let n = i;
	for (const [name, anzahl] of GRUPPEN) {
		if (n < anzahl) return name;
		n -= anzahl;
	}
	return '';
};
const aktive = () => aktiveVon(stand);
/** The ranking keeps a feature that is green or deselected for the moment, but does not count it. */
const raengeVon = (r = report) => r.raenge.filter((i) => !r.stand[i].aus && r.stand[i].wert && r.stand[i].wert !== 'gruen');
/** The report changed last stands first on the start page. */
const beruehre = () => reports[0] !== report && (reports = [report, ...reports.filter((r) => r !== report)]);
const nachbar = (i, schritt) => {
	const a = aktive();
	return a[a.indexOf(i) + schritt] ?? -1;
};
const naechsteOffene = (i) => {
	const offen = aktive().filter((k) => stand[k].wert === null && k !== i);
	return offen.find((k) => k > i) ?? offen[0] ?? -1;
};
const sage = (text) => {
	$('ansage').textContent = '';
	requestAnimationFrame(() => ($('ansage').textContent = text));
};
/** 'hoch', 'quer' or 'ohne': decides the arrangement of the rating page. */
const videoArt = () => {
	if (!report?.video) return 'ohne';
	if (video.videoWidth) return video.videoWidth >= video.videoHeight ? 'quer' : 'hoch';
	return report.video.art === 'quer' ? 'quer' : 'hoch';
};
const verhaeltnis = () => (video.videoWidth ? video.videoWidth / video.videoHeight : videoArt() === 'quer' ? 16 / 9 : 9 / 16);

/* ---------- Drawing the rating ---------- */

const streifenHtml = (s, hier = -1) =>
	aktiveVon(s)
		.map((i) => `<span${s[i].wert ? ` data-s="${s[i].wert}"` : ''}${i === hier ? ' class="jetzt"' : ''}></span>`)
		.join('');

function titelSeite(i, platz) {
	const kurz = kurzVon(i);
	const wert = stand[i].wert;
	const a = aktive();
	return `<div data-platz="${platz}"${platz ? ' inert aria-hidden="true"' : ''}><button type="button" class="titelknopf" aria-expanded="${gross}"><span class="nr">${a.indexOf(i) + 1}/${a.length}</span><span class="kurz${kurz.length > 44 ? ' lang' : ''}">${kurz}</span><span class="wahl${wert ? '' : ' offen'}">${zeichen('hoch')}<span class="wort">${wert ? STUFEN[wert] : 'offen'}</span></span></button></div>`;
}

function bilderHtml(i) {
	const { bilder } = stand[i];
	if (!bilder.length) {
		if (!report.video || nurLesen) return '';
		return `<div class="bilder-leer"><span class="rahmen"></span><span class="rahmen"></span><p>„Standbild“ übernimmt das Bild, das gerade steht.</p></div>`;
	}
	const eins = (b, n) =>
		`<div class="bild"><button type="button" class="bild-sprung" data-sprung="${b.zeit}" aria-label="Zum Standbild bei ${zeitText(b.zeit)} springen"><img src="${b.url}" alt=""></button><div class="bild-daten"><span>${zeitText(b.zeit)}</span>${nurLesen ? '' : `<button type="button" class="bild-weg" data-weg="${n}" aria-label="Standbild bei ${zeitText(b.zeit)} entfernen">${zeichen('weg')}</button>`}</div></div>`;
	return `<div class="bilder">${bilder.map(eins).join('')}${bilder.length < 2 && report.video ? '<div class="bild"><span class="rahmen"></span></div>' : ''}</div>`;
}

const fassungHtml = (i) => `<div class="fassung"${fassungOffen ? '' : ' hidden'}><p>${MERKMALE[i][1]}</p><p><b>Als Fehler</b>${MERKMALE[i][2]}</p></div>`;

const hinweisTitel = (text) => (text.length > 500 ? `Hinweis, noch ${600 - text.length} Zeichen` : 'Hinweis');

function eingabeSeite(i, platz) {
	return `<div class="eingabe-seite" data-platz="${platz}"${platz ? ' inert aria-hidden="true"' : ''}>
		<div class="feldkopf"><span><label for="hinweis-${i}">${hinweisTitel(stand[i].hinweis)}</label> <kbd>H</kbd></span><button type="button" class="fassung-knopf" aria-expanded="${fassungOffen}">${zeichen('info')}Merkmal im Wortlaut</button></div>
		${fassungHtml(i)}
		<textarea id="hinweis-${i}" data-i="${i}" maxlength="600" placeholder="${nurLesen ? 'Kein Hinweis' : 'Was genau ist zu sehen?'}" enterkeyhint="done"${nurLesen ? ' readonly' : ''}>${sicher(stand[i].hinweis)}</textarea>
		<div class="bilderplatz">${bilderHtml(i)}</div>
	</div>`;
}

/** Fills the row with the current feature and its two neighbours; `ziel` puts another feature into one of the slots. */
function zeichneReihen(ziel, richtung) {
	if (layout === 'pc') {
		$('titel-reihe').innerHTML = $('eingabe-reihe').innerHTML = '';
		$('sp-merkmal').innerHTML = `<p>${gruppeVon(jetzt)}</p><h2>${kurzVon(jetzt)}</h2>`;
		$('sp-eingabe').innerHTML = eingabeSeite(jetzt, 0);
		return;
	}
	$('sp-eingabe').innerHTML = '';
	const teile = [[jetzt, 0]];
	for (const r of [-1, 1]) {
		const i = r === richtung ? ziel : nachbar(jetzt, r);
		if (i >= 0) teile.push([i, r]);
	}
	$('titel-reihe').innerHTML = teile.map(([i, p]) => titelSeite(i, p)).join('');
	$('eingabe-reihe').innerHTML = teile.map(([i, p]) => eingabeSeite(i, p)).join('');
}

function merkmalZeile(i) {
	const s = stand[i];
	if (s.aus) return '';
	return `<li><button type="button" data-zu="${i}"${i === jetzt ? ' aria-current="true"' : ''}><span class="feld"${s.wert ? ` data-s="${s.wert}"` : ''}></span><span class="name">${kurzVon(i)}</span><span class="stufe${s.wert ? '' : ' offen'}">${s.wert ? STUFEN[s.wert] : 'offen'}</span></button></li>`;
}

function zeichneStand() {
	if (!report) return;
	const a = aktive();
	const stelle = a.indexOf(jetzt);
	const { bewertet, alle } = zahlen(stand);
	const bewerten = station === 'bewerten';
	app.classList.toggle('lesen', nurLesen);
	for (const f of felder) f.ariaDisabled = String(nurLesen);
	$('zaehler').innerHTML = bewerten ? `<b>${stelle + 1}</b>/${a.length}` : '';
	const streifen = $('streifen');
	if (streifen.childElementCount !== a.length) streifen.innerHTML = '<span></span>'.repeat(a.length);
	a.forEach((i, n) => {
		const feld = streifen.children[n];
		feld.classList.toggle('jetzt', bewerten && i === jetzt);
		if (stand[i].wert) feld.dataset.s = stand[i].wert;
		else delete feld.dataset.s;
	});
	for (const f of felder) f.setAttribute('aria-pressed', String(stand[jetzt].wert === f.dataset.s));

	// Arrows: features while rating, stations at both ends and everywhere else.
	const ecken = { fahrt: ['', 'Bewerten'], fazit: ['Bewerten', 'Teilen'], teilen: ['Fazit', ''] }[station];
	const vor = ecken ? ecken[0] : nachbar(jetzt, -1) < 0 ? 'Fahrt' : null;
	const nach = ecken ? ecken[1] : nachbar(jetzt, 1) < 0 ? 'Fazit' : null;
	$('voriges-name').textContent = vor ?? '';
	$('naechstes-name').textContent = nach ?? '';
	$('voriges').ariaLabel = vor === null ? 'Voriges Merkmal' : `Zur Station ${vor}`;
	$('naechstes').ariaLabel = nach === null ? 'Nächstes Merkmal' : `Zur Station ${nach}`;
	$('voriges').classList.toggle('leer', vor === '');
	$('naechstes').classList.toggle('leer', nach === '');
	$('sp-voriges').lastElementChild.textContent = vor === null ? 'Voriges' : `Zu „${vor}“`;
	$('sp-naechstes').firstElementChild.textContent = nach === null ? 'Nächstes' : `Zu „${nach}“`;
	const mitVideo = !!report.video;
	for (const id of ['zeitlupe', 'abspielen']) $(id).classList.toggle('leer', !mitVideo);
	$('standbild').classList.toggle('leer', !mitVideo || !bewerten || nurLesen);
	$('standbild-name').textContent = stand[jetzt].bilder.length ? `Standbild ${stand[jetzt].bilder.length}/2` : 'Standbild';
	$('spur-bilder').innerHTML = stand
		.flatMap((s) => s.bilder)
		.map((b) => `<i style="left:${(video.duration ? b.zeit / video.duration : 0) * 100}%"></i>`)
		.join('');

	$('sp-zahl').textContent = `${bewertet} von ${alle} bewertet`;
	if (layout === 'pc') {
		const liste = $('sp-liste');
		liste.innerHTML = `<h3>Merkmale</h3><ul class="liste">${a.map((i) => merkmalZeile(i)).join('')}</ul>`;
		liste.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
	}
	zeichneKopf();
}

function zeichneKopf() {
	const { bewertet, alle } = zahlen(stand);
	const wer = report.wer.trim() || 'Ohne Namen';
	$('kopf-titel').textContent = NAMEN[station] ?? '';
	const kopie = report.kopie !== null ? `Video: ${report.kopie} % gespeichert` : '';
	male($('kopf-wer'), layout === 'pc' ? `<b>${sicher(wer)}</b> <span>${kopie || sicher(report.aufgabe)}</span>` : kopie || sicher(wer));
	const zusatz = { bewerten: `${bewertet}/${alle}`, fazit: raengeVon().length ? `${raengeVon().length}/3` : '' };
	male($('reiter'), STATIONEN.map((s) => `<a href="#${s}/${report.id}" data-station="${s}"${s === station ? ' aria-current="page"' : ''}>${NAMEN[s]}${zusatz[s] ? ` <span>${zusatz[s]}</span>` : ''}</a>`).join(''));
}
function male(platz, html) {
	if (platz.gemalt !== html) platz.innerHTML = platz.gemalt = html;
}

function wort(wert) {
	const w = document.querySelector('#titel-reihe [data-platz="0"] .wahl');
	if (!w) return;
	w.classList.toggle('offen', !wert);
	w.querySelector('.wort').textContent = wert ? STUFEN[wert] : 'offen';
}

/* ---------- Measures: every bar gets a computed place, only transforms move ---------- */

const ZEIT = 36;
let TITEL = 40;
const REIHE = 60;
const M = {};
let ganzeHoehe = 0;
let letzteBreite = 0;

const amSchreiben = () => app.contains(document.activeElement) && document.activeElement.matches('textarea, input:not([type="radio"], [type="file"])');

function masse() {
	const breite = schirm.clientWidth;
	const schreibt = amSchreiben();
	// While the keyboard is open the window may look like a phone on its side; it is not.
	if (!(schreibt && breite === letzteBreite)) {
		const h = schirm.clientHeight;
		setzeLayout(breite >= 900 && h >= 500 ? 'pc' : breite > h && h < 500 ? 'quer' : 'hand');
	}
	const b = app.clientWidth;
	const h = app.clientHeight;
	if (breite !== letzteBreite || !schreibt) ganzeHoehe = h;
	ganzeHoehe = Math.max(ganzeHoehe, h);
	letzteBreite = breite;

	const art = videoArt();
	const tastatur = layout === 'hand' && schreibt && h < ganzeHoehe * 0.8;
	const starr = app.classList.contains('starr');
	if (tastatur !== app.classList.contains('tastatur')) app.classList.add('starr');
	app.classList.toggle('tastatur', tastatur);
	app.dataset.video = art;
	if (art !== 'hoch') gross = false;
	if (station === 'start' || !report) return void (starr || app.classList.remove('starr'));

	const waagerecht = layout === 'pc' || (layout === 'hand' && art !== 'hoch');
	app.dataset.ampel = waagerecht ? 'reihe' : 'spalte';
	const probe = getComputedStyle($('probe'));
	const [sr, sb, sl] = [probe.paddingRight, probe.paddingBottom, probe.paddingLeft].map(parseFloat);
	const kopf = $('kopf').offsetHeight;
	const r = verhaeltnis();
	const px = { kopf, sw: b, sp: 0, li: 0, bar: 0, unten: 0, ab: 0, af: 48, eh: 0, sh: 0, vb: 0, vh: 0 };
	Object.assign(M, { kopf, art, waagerecht });

	if (layout === 'hand') {
		// A narrow or magnified screen needs three lines for the longest titles.
		TITEL = px.ti = b < 340 ? 56 : 40;
		const werk = tastatur ? 0 : (station === 'teilen' ? 64 : 44) + sb;
		const mitBuehne = art !== 'ohne';
		const zeit = tastatur || !mitBuehne || station === 'teilen' ? 0 : ZEIT;
		const normal = ganzeHoehe - kopf - ZEIT - TITEL - 44 - sb;
		// Size of the video while rating; every other place only scales it.
		if (art === 'hoch') {
			px.vh = Math.min(normal, (b - 64) / r);
			px.vb = px.vh * r;
		} else {
			px.vb = Math.min(b, ganzeHoehe * 0.42 * r);
			px.vh = px.vb / r;
		}
		let s0;
		let s1;
		if (station === 'bewerten') {
			if (art === 'hoch') {
				s1 = tastatur ? Math.round(ganzeHoehe * 0.27) : Math.max(188, Math.round(h * 0.36));
				s0 = tastatur ? s1 : h - kopf - zeit - TITEL - werk;
			} else if (art === 'quer') s0 = s1 = tastatur ? Math.min(px.vh, ganzeHoehe * 0.27) : px.vh;
			else s0 = s1 = tastatur ? 0 : 52;
		} else {
			const ohneBild = (station !== 'teilen' && !mitBuehne) || (tastatur && !(station === 'fahrt' && reiter.fahrt === 'gesamt') && !(station === 'fazit' && reiter.fazit === 'massnahmen'));
			const anteil = station === 'fazit' || reiter.fahrt === 'angaben' || tastatur ? 0.27 : 0.36;
			s0 = s1 = ohneBild ? 0 : station === 'teilen' ? Math.round(h * 0.36) : Math.min(px.vh, Math.round(ganzeHoehe * anteil));
		}
		const ampelspalte = art === 'hoch' && station === 'bewerten';
		px.ab = ampelspalte ? klemme(b - px.vb, 64, 78) : 0;
		// The rail fits beside the shrunk video and, while the sheet is small, into the lower half of the screen.
		px.af = waagerecht ? 48 : Math.floor(klemme(Math.min(s1 - 8, kopf + s0 - 4 - h / 2) / 4, 44, 50));
		const k0 = Math.min(1, s0 / px.vh);
		const k1 = Math.min(1, s1 / px.vh);
		const mitte = (k) => Math.max(0, (b - px.ab - px.vb * k) / 2);
		Object.assign(M, {
			s0, s1, feld: px.af, h, werk,
			a: { x: art === 'hoch' && station === 'bewerten' ? 0 : mitte(k0), y: s0 - px.vh * k0, k: k0 },
			b: { x: mitte(k1), y: s1 - px.vh * k1, k: k1 }
		});
		px.eh = Math.max(0, h - kopf - s1 - zeit - TITEL - werk - (waagerecht && !tastatur ? REIHE : 0));
		px.sh = Math.max(0, h - kopf - s1 - zeit - TITEL - werk);
		px.unten = werk;
		if (station === 'teilen') legePdf(b * 0.74, 0, s1 + 40);
	} else if (layout === 'pc') {
		px.li = art === 'hoch' && b >= 1200 && station === 'bewerten' ? 320 : 0;
		px.sp = Math.round(klemme(b / 3, 400, px.li ? 440 : 480));
		px.sw = b - px.sp - px.li;
		const schmal = px.sw < 760;
		app.dataset.bar = schmal ? 'zwei' : 'eine';
		px.bar = art === 'ohne' || station === 'teilen' ? 0 : schmal ? 88 : 48;
		px.sh = h - kopf - px.bar;
		$('sp-liste').hidden = !px.li;
		px.vh = Math.min(px.sh, px.sw / r);
		px.vb = px.vh * r;
		M.fest = { x: (px.sw - px.vb) / 2, y: (px.sh - px.vh) / 2 };
		if (station === 'teilen') legePdf(px.sw - 96, px.sh - 48, px.sh);
	} else {
		px.unten = 36 + sb;
		px.sh = h - kopf - px.unten;
		px.ab = 54 + sr;
		px.sp = 52 + sl;
		px.af = Math.floor(px.sh / 4);
		const frei = b - px.ab - px.sp;
		px.vh = Math.min(px.sh, frei / r);
		px.vb = px.vh * r;
		M.fest = { x: px.sp + (frei - px.vb) / 2, y: (px.sh - px.vh) / 2 };
	}
	for (const [name, wert] of Object.entries(px)) app.style.setProperty(`--${name}`, `${wert}px`);
	$('eingabe').inert = layout === 'hand' && art === 'hoch' && !gross;
	lege(zielP());
	zeigeZeit();
	if (!starr) {
		void app.offsetHeight;
		app.classList.remove('starr');
	}
	if (schreibt && tastatur) document.activeElement.scrollIntoView({ block: 'nearest' });
}

/** 0: sheet small, 1: sheet large. Only the upright video on a phone held upright knows both. */
const zielP = () => (station !== 'bewerten' || gross ? 1 : 0);

function lege(p) {
	app.style.setProperty('--p', layout === 'hand' ? p : 0);
	if (layout !== 'hand') {
		blatt.style.transform = ampel.style.transform = '';
		video.style.transform = `translate(${M.fest.x}px, ${M.fest.y}px)`;
		return;
	}
	const zwischen = (a, b) => a + (b - a) * p;
	const s = zwischen(M.s0, M.s1);
	blatt.style.transform = `translateY(${M.kopf + s}px)`;
	video.style.transform = `translate(${zwischen(M.a.x, M.b.x)}px, ${zwischen(M.a.y, M.b.y)}px) scale(${zwischen(M.a.k, M.b.k)})`;
	ampel.style.transform = `translateY(${M.waagerecht ? M.h - M.werk - REIHE + 6 : M.kopf + s - M.feld * 4 - 4}px)`;
}

function setzeLayout(neu) {
	if (neu === layout && app.dataset.layout === neu) return;
	layout = neu;
	app.dataset.layout = neu;
	app.classList.add('starr');
	(neu === 'pc' ? $('sp-ampel') : $('report')).append(ampel);
	(neu === 'pc' ? $('sp-streifen') : $('kopf-streifen')).append($('streifen'));
	halte();
	if (neu !== 'pc') video.pause();
	if (report) zeichneReihen();
	zeichneSeite();
	setTimeout(() => app.classList.remove('starr'), 0);
}

function setzeGross(wert) {
	if (layout !== 'hand' || M.art !== 'hoch') return;
	gross = wert;
	lege(zielP());
	$('eingabe').inert = !gross;
	for (const k of document.querySelectorAll('.titelknopf')) k.setAttribute('aria-expanded', String(gross));
	$('angebot').hidden = gross || !angebotWartet;
	if (!gross) angebotWartet = false;
}
function schalteFassung() {
	fassungOffen = !fassungOffen;
	for (const f of document.querySelectorAll('.fassung')) f.hidden = !fassungOffen;
	for (const f of document.querySelectorAll('.fassung-knopf')) f.setAttribute('aria-expanded', String(fassungOffen));
}

/* ---------- Changing the feature ---------- */

let wechselZeit = 0;

function schliesseWechsel() {
	if (!wechselZeit) return;
	clearTimeout(wechselZeit);
	wechselZeit = 0;
	app.classList.add('zieht');
	app.style.setProperty('--w', 0);
	zeichneReihen();
	void app.offsetHeight;
	app.classList.remove('zieht');
}

function wechsle(ziel, richtung = ziel > jetzt ? 1 : -1) {
	halte();
	if (ziel < 0 || ziel === jetzt) return;
	schliesseWechsel();
	weiter.zeit = -1e4;
	document.activeElement?.closest?.('.eingabe-seite') && document.activeElement.blur();
	$('angebot').hidden = true;
	angebotWartet = false;
	if (layout === 'pc') {
		jetzt = ziel;
		zeichneReihen();
	} else {
		zeichneReihen(ziel, richtung);
		void app.offsetHeight;
		jetzt = ziel;
		app.classList.remove('zieht');
		app.style.setProperty('--w', -richtung);
		wechselZeit = setTimeout(schliesseWechsel, RUHE.matches ? 0 : 220);
	}
	zeichneStand();
	sage(`Merkmal ${aktive().indexOf(jetzt) + 1}: ${kurzVon(jetzt)}, ${stand[jetzt].wert ? STUFEN[stand[jetzt].wert] : 'offen'}`);
}

function schritt(r) {
	if (station !== 'bewerten') {
		const ziel = STATIONEN[STATIONEN.indexOf(station) + r];
		if (ziel) geh(ziel);
		return;
	}
	const ziel = nachbar(jetzt, r);
	if (ziel < 0) geh(r < 0 ? 'fahrt' : 'fazit');
	else wechsle(ziel, r);
}

/* ---------- Traffic light and automatic advance ---------- */

let weiterZeit = 0;
/** The touch that just happened stopped a running advance. */
let angehalten = false;
/** The last automatic advance: when it happened and which feature it left. */
let weiter = { zeit: -1e4, von: -1 };
let angebotWartet = false;

/** Whoever reaches for the hint right after the advance means the feature just rated. */
function holeZurueck() {
	if (performance.now() - weiter.zeit > 1000) return false;
	const { von } = weiter;
	wechsle(von);
	schliesseWechsel();
	return true;
}

function halte() {
	angehalten = weiterZeit > 0;
	clearTimeout(weiterZeit);
	weiterZeit = 0;
	$('titelzeile').classList.remove('laeuft');
}

function bewerte(wert) {
	if (nurLesen) return;
	schliesseWechsel();
	const s = stand[jetzt];
	// A correction before the advance counts as the first choice and starts the time anew.
	const erste = wert !== null && (s.wert === null || angehalten);
	angehalten = false;
	s.wert = wert;
	beruehre();
	wort(wert);
	zeichneStand();
	sage(wert ? STUFEN[wert] : 'Bewertung aufgehoben');
	$('angebot').hidden = true;
	angebotWartet = false;
	if (!erste || layout === 'pc') return;
	const ziel = naechsteOffene(jetzt);
	if (ziel < 0) {
		if (gross) angebotWartet = true;
		else {
			weiterZeit = setTimeout(() => {
				$('angebot').hidden = false;
				sage('Alle Merkmale bewertet');
			}, 500);
		}
	} else if (auto && !gross) {
		$('titelzeile').classList.add('laeuft');
		const von = jetzt;
		weiterZeit = setTimeout(() => {
			wechsle(ziel);
			weiter = { zeit: performance.now(), von };
		}, 500);
	}
}
// Every touch stops the advance, before it does anything else.
app.addEventListener('pointerdown', halte, true);
app.addEventListener('keydown', halte, true);

{
	let zeiger = null;
	let start = -1;
	let vor = -1;
	let gezogen = false;
	let erledigt = false;

	const zeigeVor = (n) => {
		felder.forEach((f, i) => {
			f.classList.toggle('vor', gezogen && i === n);
			f.classList.toggle('fort', gezogen && i !== n);
		});
		wort(gezogen ? (n < 0 ? stand[jetzt].wert : FOLGE[n]) : stand[jetzt].wert);
	};
	const feldBei = (e) => {
		const r = ampel.getBoundingClientRect();
		if (app.dataset.ampel === 'reihe') return e.clientY < r.top - 56 || e.clientY > r.bottom + 56 ? -1 : klemme(Math.floor((e.clientX - r.left) / (r.width / 4)), 0, 3);
		return e.clientX < r.left - 56 ? -1 : klemme(Math.floor((e.clientY - r.top) / (r.height / 4)), 0, 3);
	};
	const ende = () => {
		zeiger = null;
		gezogen = false;
		zeigeVor(-1);
	};
	ampel.addEventListener('pointerdown', (e) => {
		if (zeiger !== null || e.button || nurLesen) return;
		schliesseWechsel();
		zeiger = e.pointerId;
		start = vor = feldBei(e);
		gezogen = false;
	});
	ampel.addEventListener('pointermove', (e) => {
		if (e.pointerId !== zeiger) return;
		const n = feldBei(e);
		if (!gezogen && n !== start) {
			gezogen = true;
			ampel.setPointerCapture(zeiger);
		}
		if (gezogen && n !== vor) zeigeVor(n);
		vor = n;
	});
	ampel.addEventListener('pointerup', (e) => {
		if (e.pointerId !== zeiger) return;
		const war = gezogen;
		const n = vor;
		ende();
		erledigt = true;
		setTimeout(() => (erledigt = false), 60);
		if (!war) bewerte(stand[jetzt].wert === FOLGE[start] ? null : FOLGE[start]);
		else if (n >= 0 && FOLGE[n] !== stand[jetzt].wert) bewerte(FOLGE[n]);
	});
	ampel.addEventListener('pointercancel', ende);
	// Keyboard and screen readers arrive as a click without a pointer before it.
	ampel.addEventListener('click', (e) => {
		if (erledigt) return;
		const s = e.target.closest('button')?.dataset.s;
		if (s) bewerte(stand[jetzt].wert === s ? null : s);
	});
}

/* ---------- Video ---------- */

let bild = 1 / 30;
let sucht = null;
let quelle = '';

function ladeVideo(spielt = false) {
	const v = report?.video;
	const url = v ? v.url : '';
	$('kein-video').hidden = !!v;
	video.hidden = !v;
	if (url === quelle) return;
	quelle = url;
	bild = url.startsWith('platzhalter') ? 1 / 25 : 1 / 30;
	sucht = null;
	if (!url) {
		video.removeAttribute('src');
		video.load();
		return;
	}
	video.src = url;
	video.load();
	if (spielt) video.play().catch(() => {});
}

function zeigeZeit(t = sucht ?? video.currentTime) {
	const dauer = video.duration || 0;
	const anteil = dauer ? klemme(t / dauer, 0, 1) : 0;
	$('spur-voll').style.transform = `scaleX(${anteil})`;
	$('spur-marke').style.transform = `translateX(${anteil * ($('spur').clientWidth - 8)}px)`;
	$('zeit').textContent = zeitText(t);
	$('spur').setAttribute('aria-valuemax', dauer.toFixed(1));
	$('spur').setAttribute('aria-valuenow', t.toFixed(2));
	$('spur').setAttribute('aria-valuetext', `${zeitText(t)} von ${zeitText(dauer)} Sekunden`);
}
// Only one seek at a time; the newest place wins as soon as the frame before it is on screen.
function suche(t) {
	const dauer = video.duration || 0;
	sucht = klemme(t, 0, Math.max(0, dauer - 0.01));
	if (!video.seeking) video.currentTime = sucht;
	zeigeZeit(sucht);
}
video.addEventListener('seeked', () => {
	if (sucht !== null && Math.abs(video.currentTime - sucht) > 0.002) video.currentTime = sucht;
	else sucht = null;
});
function einBild(r) {
	if (!report?.video) return;
	video.pause();
	const n = Math.floor((sucht ?? video.currentTime) / bild + 0.02);
	suche((n + r + 0.5) * bild);
}
function spiele() {
	if (!report?.video) return;
	if (video.paused) video.play().catch(() => {});
	else video.pause();
}
function laufend() {
	if (video.paused) return;
	zeigeZeit(video.currentTime);
	requestAnimationFrame(laufend);
}
const zeigeSpielt = () => {
	const spielt = !video.paused;
	$('abspielen').querySelector('use').setAttribute('href', `#i-${spielt ? 'pause' : 'abspielen'}`);
	$('abspielen').ariaLabel = spielt ? 'Anhalten' : 'Abspielen';
	if (spielt) laufend();
};
video.addEventListener('play', zeigeSpielt);
video.addEventListener('pause', zeigeSpielt);
video.addEventListener('loadedmetadata', () => {
	if (!report) return;
	masse();
	if (video.paused) suche(report.stelle || (quelle.startsWith('platzhalter') ? video.duration * 0.62 : 0.01));
	zeichneStand();
});
video.addEventListener('error', () => {
	if (!quelle || !report?.video) return;
	report.fehlt = { name: report.video.name, dauer: '', unlesbar: true };
	setzeVideo(null);
	sage('Dieses Video lässt sich nicht abspielen. Wähle ein anderes.');
});
// The real frame rate, taken from the distance of two frames while the video plays.
if ('requestVideoFrameCallback' in video) {
	let vorher = null;
	const miss = (_, daten) => {
		if (vorher !== null && !video.paused) {
			const d = daten.mediaTime - vorher;
			if (d > 1 / 245 && d < 1 / 20) bild = Math.min(bild === 1 / 30 ? d : bild, d);
		}
		vorher = daten.mediaTime;
		video.requestVideoFrameCallback(miss);
	};
	video.requestVideoFrameCallback(miss);
}
function schalteZeitlupe() {
	const an = video.playbackRate === 1;
	video.defaultPlaybackRate = video.playbackRate = an ? 0.5 : 1;
	$('zeitlupe').setAttribute('aria-pressed', String(an));
}

function nimmStandbild() {
	if (station !== 'bewerten' || nurLesen) return;
	const s = stand[jetzt];
	if (s.bilder.length >= 2) {
		setzeGross(true);
		const platz = document.querySelector('.eingabe-seite[data-platz="0"] .bilderplatz');
		if (!platz.querySelector('.bilder-voll')) platz.insertAdjacentHTML('afterbegin', '<p class="bilder-voll">Höchstens zwei Standbilder. Entferne zuerst eines.</p>');
		platz.scrollIntoView({ block: 'nearest' });
		sage('Höchstens zwei Standbilder. Entferne zuerst eines.');
		return;
	}
	if (!video.videoWidth) return;
	const i = jetzt;
	const zeit = video.currentTime;
	if ([...s.bilder, ...(s.unterwegs ?? [])].some((b) => Math.abs(b.zeit - zeit) < bild / 2)) return sage('Dieses Bild ist schon übernommen.');
	(s.unterwegs ??= []).push({ zeit });
	const faktor = Math.min(1, 960 / Math.max(video.videoWidth, video.videoHeight));
	const c = document.createElement('canvas');
	c.width = Math.round(video.videoWidth * faktor);
	c.height = Math.round(video.videoHeight * faktor);
	c.getContext('2d').drawImage(video, 0, 0, c.width, c.height);
	buehne.classList.remove('ausloesen');
	void buehne.offsetWidth;
	buehne.classList.add('ausloesen');
	c.toBlob(
		(blob) => {
			s.unterwegs = s.unterwegs.filter((b) => b.zeit !== zeit);
			if (!blob) return;
			beruehre();
			s.bilder.push({ url: URL.createObjectURL(blob), zeit });
			zeichneBilder(i);
			sage(`Standbild ${s.bilder.length} von 2 übernommen`);
		},
		'image/jpeg',
		0.85
	);
}
function zeichneBilder(i) {
	const platz = document.querySelector(`#hinweis-${i}`)?.parentElement.querySelector('.bilderplatz');
	if (platz) platz.innerHTML = bilderHtml(i);
	zeichneStand();
}

$('bild-zurueck').onclick = () => einBild(-1);
$('bild-vor').onclick = () => einBild(1);
$('abspielen').onclick = spiele;
$('zeitlupe').onclick = schalteZeitlupe;
$('standbild').onclick = nimmStandbild;
$('voriges').onclick = $('sp-voriges').onclick = () => schritt(-1);
$('sp-naechstes').onclick = () => schritt(1);
// Right after the automatic advance a tap on the arrow meant that same step, not a second one.
$('naechstes').onclick = () => performance.now() - weiter.zeit > 700 && schritt(1);

/* ---------- Gestures on the video and on the time bar ---------- */

const WEG = 12;
const ACHSE = 1.5;
const RAND = 24;

{
	// Unless the page claims a drag, Chrome takes it for a fling and swallows the next tap, wherever it lands.
	let x = 0;
	let y = 0;
	let eigen = null;
	app.addEventListener('touchstart', (e) => {
		({ clientX: x, clientY: y } = e.touches[0]);
		eigen = e.target.closest('.ampel, .buehne, .spur, .bogen-kopf, [data-griff], .app[data-station="bewerten"] .titelzeile, .eingabe');
	}, { passive: true });
	app.addEventListener('touchmove', (e) => {
		if (!eigen || !e.cancelable) return;
		const dx = Math.abs(e.touches[0].clientX - x);
		const dy = Math.abs(e.touches[0].clientY - y);
		if (Math.hypot(dx, dy) >= WEG && (!eigen.matches('.eingabe') || dx > ACHSE * dy)) e.preventDefault();
	}, { passive: false });
}

{
	// Dragging on the picture is the fine way: 300 px are 4 seconds, whatever the length of the video.
	let z = null;
	buehne.addEventListener('pointerdown', (e) => {
		if (z || e.button || !report?.video || station === 'teilen') return;
		if (layout === 'hand' && amSchreiben()) return document.activeElement.blur();
		const r = app.getBoundingClientRect();
		z = { id: e.pointerId, x: e.clientX, y: e.clientY, rand: layout !== 'pc' && (e.clientX - r.left < RAND || r.right - e.clientX < RAND), art: '', t: 0 };
	});
	buehne.addEventListener('pointermove', (e) => {
		if (!z || e.pointerId !== z.id) return;
		const dx = e.clientX - z.x;
		const dy = e.clientY - z.y;
		if (!z.art) {
			if (Math.hypot(dx, dy) < WEG) return;
			z.art = !z.rand && Math.abs(dx) > ACHSE * Math.abs(dy) ? 'spulen' : 'nichts';
			if (z.art === 'spulen') {
				buehne.setPointerCapture(z.id);
				video.pause();
				z.t = video.currentTime;
				z.x = e.clientX;
			}
			return;
		}
		if (z.art === 'spulen') suche(z.t + ((e.clientX - z.x) / 300) * 4);
	});
	buehne.addEventListener('pointerup', (e) => {
		if (!z || e.pointerId !== z.id) return;
		if (!z.art) spiele();
		z = null;
	});
	buehne.addEventListener('pointercancel', () => (z = null));
}
{
	const spur = $('spur');
	let id = null;
	const setze = (e) => {
		const r = spur.getBoundingClientRect();
		suche(klemme((e.clientX - r.left - 4) / (r.width - 8), 0, 1) * (video.duration || 0));
	};
	spur.addEventListener('pointerdown', (e) => {
		if (e.button) return;
		id = e.pointerId;
		spur.setPointerCapture(id);
		video.pause();
		setze(e);
	});
	spur.addEventListener('pointermove', (e) => e.pointerId === id && setze(e));
	for (const n of ['pointerup', 'pointercancel']) {
		spur.addEventListener(n, () => {
			id = null;
			spur.blur();
		});
	}
}

/* ---------- Gestures on the sheet ---------- */

{
	let z = null;
	let schluck = false;
	blatt.addEventListener('pointerdown', (e) => {
		if (z || e.button || station !== 'bewerten') return;
		const zeile = e.target.closest('.titelzeile');
		if (!(zeile || e.target.closest('.eingabe')) || e.target.closest('textarea, .angebot')) return;
		const r = app.getBoundingClientRect();
		z = { id: e.pointerId, x: e.clientX, y: e.clientY, zeile: !!zeile, rand: e.clientX - r.left < RAND || r.right - e.clientX < RAND, breite: r.width, art: '', spur: [] };
	});
	blatt.addEventListener('pointermove', (e) => {
		if (!z || e.pointerId !== z.id) return;
		const dx = e.clientX - z.x;
		const dy = e.clientY - z.y;
		if (!z.art) {
			if (Math.hypot(dx, dy) < WEG) return;
			if (!z.rand && Math.abs(dx) > ACHSE * Math.abs(dy)) z.art = 'wischen';
			else if (z.zeile && layout === 'hand' && M.art === 'hoch' && Math.abs(dy) > Math.abs(dx)) z.art = 'ziehen';
			else z.art = 'nichts';
			if (z.art === 'nichts') return;
			schliesseWechsel();
			blatt.setPointerCapture(z.id);
			app.classList.add('zieht');
			z.x = e.clientX;
			z.y = e.clientY;
			z.p = gross ? 1 : 0;
			return;
		}
		z.spur.push([e.timeStamp, dx, dy]);
		if (z.spur.length > 6) z.spur.shift();
		if (z.art === 'wischen') {
			const w = (e.clientX - z.x) / z.breite;
			const frei = nachbar(jetzt, w < 0 ? 1 : -1) >= 0;
			app.style.setProperty('--w', frei ? klemme(w, -1, 1) : Math.sign(w) * 0.12 * (1 - Math.exp(-Math.abs(w) * 4)));
		} else if (z.art === 'ziehen') {
			z.pJetzt = klemme(z.p - (e.clientY - z.y) / Math.max(1, M.s0 - M.s1), 0, 1);
			lege(z.pJetzt);
		}
	});
	const ende = (e, abbruch) => {
		if (!z || e.pointerId !== z.id) return;
		const g = z;
		z = null;
		if (!g.art) return;
		schluck = true;
		setTimeout(() => (schluck = false), 60);
		app.classList.remove('zieht');
		const [a, b] = [g.spur[0], g.spur.at(-1)];
		const tempo = (n) => (a && b && b[0] > a[0] ? (b[n] - a[n]) / (b[0] - a[0]) : 0);
		if (g.art === 'wischen') {
			const dx = e.clientX - g.x;
			const r = dx < 0 ? 1 : -1;
			const ziel = nachbar(jetzt, r);
			const weit = Math.abs(dx) > g.breite * 0.25 || (Math.abs(dx) > 24 && Math.abs(tempo(1)) > 0.3 && Math.sign(tempo(1)) === Math.sign(dx));
			if (!abbruch && weit && ziel >= 0) wechsle(ziel, r);
			else app.style.setProperty('--w', 0);
		} else if (g.art === 'ziehen') {
			const v = tempo(2);
			setzeGross(abbruch ? gross : Math.abs(v) > 0.3 ? v < 0 : (g.pJetzt ?? g.p) > 0.5);
		}
	};
	blatt.addEventListener('pointerup', (e) => ende(e, false));
	blatt.addEventListener('pointercancel', (e) => ende(e, true));
	blatt.addEventListener(
		'click',
		(e) => {
			if (!schluck) return;
			e.stopPropagation();
			e.preventDefault();
		},
		true
	);
	const klick = (e) => {
		const k = e.target.closest('button');
		if (!k) return;
		if (k.classList.contains('titelknopf')) {
			if (layout === 'hand' && M.art === 'hoch') {
				if (!gross) holeZurueck();
				setzeGross(!gross);
			} else if (layout === 'hand') schalteFassung();
		} else if (k.classList.contains('fassung-knopf')) schalteFassung();
		else if (k.dataset.sprung) {
			video.pause();
			suche(Number(k.dataset.sprung));
		} else if (k.dataset.weg) {
			const [weg] = stand[jetzt].bilder.splice(Number(k.dataset.weg), 1);
			URL.revokeObjectURL(weg.url);
			zeichneBilder(jetzt);
		}
	};
	blatt.addEventListener('click', klick);
	$('sp-eingabe').addEventListener('click', klick);
	const tippe = (e) => {
		if (!e.target.dataset.i) return;
		stand[Number(e.target.dataset.i)].hinweis = e.target.value;
		e.target.labels[0].textContent = hinweisTitel(e.target.value);
		beruehre();
	};
	// "Done" on the keyboard of the phone closes it; on the PC Enter stays a new line.
	blatt.addEventListener('keydown', (e) => {
		if (e.key !== 'Enter' || !e.target.dataset.i || layout === 'pc') return;
		e.preventDefault();
		e.target.blur();
	});
	blatt.addEventListener('focusin', (e) => {
		if (e.target.dataset.i && Number(e.target.dataset.i) === jetzt && holeZurueck()) document.querySelector('#eingabe-reihe [data-platz="0"] textarea').focus({ preventScroll: true });
	});
	blatt.addEventListener('input', tippe);
	$('sp-eingabe').addEventListener('input', tippe);
	app.addEventListener('focusin', () => {
		app.classList.toggle('schreibt', amSchreiben());
		masse();
	});
	app.addEventListener('focusout', () =>
		setTimeout(() => {
			app.classList.toggle('schreibt', amSchreiben());
			masse();
		}, 0)
	);
}

/* ---------- Keys: rest while a text field has the focus ---------- */

document.addEventListener('keydown', (e) => {
	if (e.target.closest?.('.steuer') || !$('bogen').hidden || station === 'start' || e.ctrlKey || e.metaKey || e.altKey) return;
	if (amSchreiben()) {
		if (e.key === 'Escape') document.activeElement.blur();
		return;
	}
	if (e.target.matches?.('[type="radio"]') && (e.key === ' ' || e.key.startsWith('Arrow'))) return;
	const knopf = document.activeElement?.closest?.('button, a, summary');
	const tun = {
		ArrowLeft: () => (e.shiftKey ? suche((sucht ?? video.currentTime) - 1) : einBild(-1)),
		ArrowRight: () => (e.shiftKey ? suche((sucht ?? video.currentTime) + 1) : einBild(1)),
		z: () => report.video && schalteZeitlupe(),
		' ': knopf ? null : spiele
	};
	if (station === 'bewerten') {
		tun.ArrowUp = () => schritt(-1);
		tun.ArrowDown = () => schritt(1);
		tun.s = () => report.video && nimmStandbild();
		tun.h = () => $('sp-eingabe').querySelector('textarea')?.focus();
		FOLGE.forEach((s, n) => (tun[n + 1] = () => bewerte(stand[jetzt].wert === s ? null : s)));
	}
	if (station === 'teilen') for (const k of ['ArrowLeft', 'ArrowRight', ' ', 'z']) delete tun[k];
	const f = tun[e.key.length === 1 ? e.key.toLowerCase() : e.key];
	if (!f || (e.repeat && !e.key.startsWith('Arrow'))) return;
	e.preventDefault();
	f();
});
// A click with the mouse or a finger leaves no focus on a button, so the next key goes to the video.
app.addEventListener('click', (e) => e.detail > 0 && !$('bogen').contains(e.target) && e.target.closest('button, a')?.blur());
