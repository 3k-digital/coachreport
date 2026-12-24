// Start page, the stations Fahrt, Fazit and Teilen, the sheets from below, and the controls of the draft.
'use strict';

const STATIONEN = ['fahrt', 'bewerten', 'fazit', 'teilen'];
const NAMEN = { fahrt: 'Fahrt', bewerten: 'Bewerten', fazit: 'Fazit', teilen: 'Teilen' };
const BREIT = matchMedia('(min-width: 900px) and (min-height: 500px)');
const mitLeiste = () => BREIT.matches && frage.get('leiste') !== '0';
/** The open half of a station on the phone; the PC shows both. */
const reiter = { fahrt: 'angaben', fazit: 'fehler' };
const REITER = {
	fahrt: [['angaben', 'Angaben'], ['gesamt', 'Gesamtbild']],
	fazit: [['fehler', 'Fehler'], ['massnahmen', 'Korrekturmaßnahmen']]
};
let voll = false;

const name = (r) => r.wer.trim() || 'Ohne Namen';
const summeMb = () => reports.reduce((n, r) => n + (r.video?.mb ?? 0), 0);
const isoVon = (d) => d.split('.').reverse().join('-');
const vonIso = (d) => d.split('-').reverse().join('.');
const mehrzahl = (n, eins, viele) => `${n} ${n === 1 ? eins : viele}`;
const dauerText = () => {
	if (!report.video) return '';
	const s = Math.round(video.duration || 0);
	return s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : (report.video.dauer ?? '');
};
const kupfer = (text, icon, daten = '') => `<button type="button" class="kupfer" ${daten}>${zeichen(icon)}<span>${text}</span></button>`;
const info = (id, text) => `<button type="button" class="info-knopf" data-info="${id}" aria-expanded="false" aria-controls="${id}" aria-label="Erklärung">${zeichen('info')}</button><p class="info-text" id="${id}" hidden>${text}</p>`;

/* ---------- Start page ---------- */

function reportZeile(r) {
	const { bewertet, alle } = zahlen(r.stand);
	const speicher = r.video ? belegt(r.video.mb) : r.fehlt ? 'Video fehlt' : 'kein Video';
	return `<li><button type="button" class="report-zeile" data-report="${r.id}">
		<span class="z-wer${r.wer ? '' : ' ohne'}">${sicher(name(r))}</span>
		<span class="z-aufgabe">${sicher(r.aufgabe)}</span>
		<span class="z-disziplin">${r.disziplin}</span>
		<span class="z-datum">${layout === 'pc' ? r.datum : r.datum.slice(0, 6)}</span>
		<span class="z-speicher">${speicher}</span>
		<span class="streifen" aria-hidden="true">${streifenHtml(r.stand)}</span>
		<span class="z-stand">${bewertet} von ${alle}<span class="ansage"> Merkmalen bewertet</span></span>
	</button></li>`;
}
function weiterBei(r) {
	const { bewertet, alle } = zahlen(r.stand);
	const satz = bewertet === alle ? 'Alles bewertet' : `${bewertet} von ${alle} bewertet`;
	return `<button type="button" class="weiter-bei" data-report="${r.id}">
		<span class="w-text"><b>Weiter bei ${sicher(name(r))}</b><span>${sicher(r.aufgabe)}</span></span>
		<span class="w-stand">${satz}</span>${zeichen('rechts')}
		<span class="streifen" aria-hidden="true">${streifenHtml(r.stand)}</span>
	</button>`;
}
function zeichneStart() {
	const [erster, ...rest] = reports;
	const kopf = `<header class="start-kopf"><h1>Coachreport</h1><button type="button" data-menue aria-label="Menü">${zeichen('menue')}</button></header>`;
	const neu = kupfer('Neuer Report', 'plus', 'data-neu');
	const band = voll ? `<div class="band" role="alert">${bandHtml()}</div>` : '';
	const leer = `<div class="erster"><h2>Aus einer Fahrt wird ein Report</h2><ol>
		<li>${zeichen('video')}<span>Video der Fahrt wählen</span></li>
		<li><span class="ampelzeichen" aria-hidden="true"><i data-s="gruen"></i><i data-s="gelb"></i><i data-s="orange"></i><i data-s="rot"></i></span><span>Merkmale mit der Ampel bewerten</span></li>
		<li>${zeichen('datei')}<span>Als PDF weitergeben</span></li></ol>
		<p>Videos bleiben auf diesem Gerät, ohne Konto und ohne Server.</p></div>`;
	if (layout === 'pc') {
		$('start').innerHTML = `${band}${kopf}<div class="start-rolle"><div class="tafel">
			${erster ? `<div class="tafel-oben">${weiterBei(erster)}${neu}</div>
			<div class="tafel-titel"><h2>Reports</h2><button type="button" data-speicher>${belegt(summeMb())} belegt</button></div>
			<div class="spaltenkopf" aria-hidden="true"><span>Fahrer*in, Fahraufgabe</span><span>Disziplin</span><span>Datum</span><span>Speicher</span><span>Stand</span></div>
			<ul class="reportliste">${reports.map(reportZeile).join('')}</ul>` : `${leer}<div class="erster-knopf">${neu}</div>`}
		</div></div>`;
		return;
	}
	$('start').innerHTML = `${band}${kopf}
		<div class="start-rolle">${erster ? `<ul class="reportliste" aria-label="Weitere Reports">${rest.map(reportZeile).join('')}</ul>` : leer}</div>
		<div class="start-fuss">${erster ? weiterBei(erster) : ''}<div class="fuss-knopf">${neu}</div></div>`;
}
$('start').addEventListener('click', (e) => {
	const k = e.target.closest('button');
	if (!k) return;
	if (k.dataset.report) {
		const r = reports.find((x) => x.id === k.dataset.report);
		const { bewertet, alle } = zahlen(r.stand);
		geh(bewertet < alle ? 'bewerten' : raengeVon(r).length ? 'teilen' : 'fazit', r);
	} else if ('neu' in k.dataset) oeffneNeu();
	else if ('menue' in k.dataset) oeffneMenue();
	else if ('speicher' in k.dataset || 'freigeben' in k.dataset) oeffneSpeicher();
});

/* ---------- Stations ---------- */

const bandHtml = () => (voll ? `${zeichen('fehler')}<p><b>Änderungen werden nicht gespeichert.</b> Der Speicher ist voll.</p><button type="button" data-freigeben>Freigeben</button>` : `${zeichen('info')}<p><b>In einem anderen Fenster geöffnet.</b> Hier kannst du nur lesen.</p>`);

const feldHtml = (id, titel, wert, mehr = '') => `<div class="feldblock"><label for="f-${id}">${titel}</label><input id="f-${id}" data-feld="${id}" value="${sicher(wert)}" autocomplete="off" enterkeyhint="done" ${mehr}${nurLesen ? ' readonly' : ''}></div>`;

const disziplinHtml = (wert) => `<fieldset class="wahl-feld"><legend>Disziplin</legend>${['Ski alpin', 'Snowboard'].map((d) => `<label><input type="radio" name="disziplin" value="${d}"${d === wert ? ' checked' : ''}${nurLesen ? ' disabled' : ''}><span>${d}</span></label>`).join('')}</fieldset>`;

const ohneVideo = () => (report.fehlt ? (report.fehlt.unlesbar ? 'Video lässt sich nicht abspielen' : report.fehlt.weg ? 'Video entfernt' : 'Video fehlt') : 'Kein Video');
const fehltText = () => [report.fehlt.name, report.fehlt.dauer].filter(Boolean).join(', ');

function angabenHtml() {
	const mehr = `<div class="paar">${feldHtml('coach', 'Coach', report.coach)}${feldHtml('datum', 'Datum der Fahrt', isoVon(report.datum), 'type="date"')}</div>${disziplinHtml(report.disziplin)}`;
	const v = report.video;
	const karte = v
		? `<div class="videokarte">${zeichen('video')}<p><b>${sicher(v.name)}</b><span>${[dauerText(), belegt(v.mb)].filter(Boolean).join(', ')}, ${report.kopie === null ? 'auf diesem Gerät gespeichert' : `wird gespeichert, ${report.kopie} %`}</span></p></div>
			${nurLesen ? '' : '<div class="knopfpaar"><button type="button" class="leise" data-videowahl>Anderes Video</button><button type="button" class="weg" data-videoweg>Video entfernen</button></div>'}`
		: `<div class="videokarte">${zeichen('video')}<p><b>${ohneVideo()}</b><span>${report.fehlt ? sicher(fehltText()) : 'Bewerten geht auch ohne.'}</span></p></div>${kupfer('Video wählen', 'video', 'data-videowahl')}`;
	return `${feldHtml('wer', 'Fahrer*in', report.wer, 'maxlength="80"')}
		${feldHtml('aufgabe', 'Fahraufgabe', report.aufgabe, 'maxlength="120" placeholder="z. B. Kurzschwung im Steilhang"')}
		${layout === 'pc' ? mehr : `<details class="mehr"><summary><span>${sicher(report.coach)}, ${report.datum}, ${report.disziplin}</span>${zeichen('hoch')}</summary>${mehr}</details>`}
		<div class="videoblock">${karte}</div>
		<p class="satz">Filme nur Personen, die einverstanden sind.</p>`;
}
const gesamtHtml = () => `<div class="feldblock fuellt"><label for="f-gesamt">Gesamtbild</label><textarea id="f-gesamt" data-feld="gesamt" maxlength="1500" placeholder="Kurze Einschätzung der ganzen Fahrt"${nurLesen ? ' readonly' : ''}>${sicher(report.gesamt)}</textarea></div>`;

function raengeHtml() {
	const raenge = raengeVon();
	return `<ol class="raenge" id="raenge">${[0, 1, 2]
		.map((n) => {
			const i = raenge[n];
			if (i === undefined) return `<li class="rang frei"><span class="rang-zahl">${n + 1}</span><span class="rang-text">frei</span></li>`;
			const knoepfe = nurLesen
				? ''
				: `${n ? `<button type="button" data-hoch="${n}" aria-label="Einen Rang nach oben">${zeichen('hoch')}</button>` : ''}<button type="button" data-heraus="${n}" aria-label="Aus der Rangfolge nehmen">${zeichen('zu')}</button>`;
			return `<li class="rang" data-rang="${n}"><span class="rang-griff"${nurLesen ? '' : ' data-griff'}><span class="rang-zahl">${n + 1}</span>${nurLesen ? '' : zeichen('griff')}</span><span class="rang-text">${n ? '' : '<b>Hauptfehler</b>'}${MERKMALE[i][2]}</span>${knoepfe}</li>`;
		})
		.join('')}</ol>`;
}
function kandidatenHtml() {
	const a = aktive().filter((i) => stand[i].wert);
	if (!a.length) return '<p class="satz nichts">Noch kein Merkmal bewertet.</p>';
	const wahl = a.filter((i) => stand[i].wert !== 'gruen').sort((x, y) => FOLGE.indexOf(stand[y].wert) - FOLGE.indexOf(stand[x].wert) || x - y);
	if (!wahl.length) return '<p class="satz nichts">Bisher ist alles grün, es gibt keinen Fehler zum Einordnen.</p>';
	const frei = wahl.filter((i) => !raengeVon().includes(i));
	const besetzt = raengeVon().length >= 3 || nurLesen;
	return `${frei.length ? `<ul class="liste kandidaten" aria-label="Bewertete Merkmale">${frei
		.map((i) => `<li><button type="button" data-rang-neu="${i}"${besetzt ? ' disabled' : ''}><span class="feld" data-s="${stand[i].wert}"></span><span class="name">${kurzVon(i)}</span><span class="stufe">${STUFEN[stand[i].wert]}</span>${besetzt ? '' : zeichen('plus')}</button></li>`)
		.join('')}</ul>` : ''}`;
}
function massnahmenHtml() {
	const n = report.massnahmen.length;
	return `<ol class="massnahmen">${report.massnahmen
		.map((t, i) => `<li><textarea rows="1" data-massnahme="${i}" maxlength="200" aria-label="Korrekturmaßnahme ${i + 1}" enterkeyhint="done"${nurLesen ? ' readonly' : ''}>${sicher(t)}</textarea>${nurLesen ? '' : `<button type="button" data-massnahme-weg="${i}" aria-label="Korrekturmaßnahme ${i + 1} entfernen">${zeichen('zu')}</button>`}</li>`)
		.join('')}</ol>${n < 6 && !nurLesen ? `<button type="button" class="leise voll" data-massnahme-neu>${zeichen('plus')}Korrekturmaßnahme hinzufügen</button>` : ''}${entfernt ? '<p class="satz zurueck">Korrekturmaßnahme entfernt. <button type="button" class="text-knopf" data-massnahme-zurueck>Rückgängig</button></p>' : ''}`;
}
/** The measure taken out last, until something else happens. */
let entfernt = null;

function teilenHtml() {
	const { bewertet, alle } = zahlen(stand);
	const offen = alle - bewertet;
	const bilder = aktive().reduce((n, i) => n + (stand[i].wert ? stand[i].bilder.length : 0), 0);
	const mengen = [[bewertet, 'Merkmal', 'Merkmale'], [bilder, 'Standbild', 'Standbilder'], [raengeVon().length, 'Fehler', 'Fehler'], [report.massnahmen.filter((m) => m.trim()).length, 'Korrekturmaßnahme', 'Korrekturmaßnahmen']];
	const drin = mengen.filter(([n], i) => n || !i).map((m) => mehrzahl(...m));
	return `<div id="ergebnis" role="status"></div>
		${report.wer.trim() && !nameOffen ? '' : `<div class="meldung${report.wer.trim() ? ' erledigt' : ''}">${zeichen('warn')}<p><b>Der Name fehlt.</b> Auf dem PDF steht sonst nur „Report“.</p>${feldHtml('wer', 'Fahrer*in', report.wer, 'maxlength="80"')}</div>`}
		${offen ? `<div class="meldung">${zeichen('warn')}<p><b>${offen === 1 ? '1 Merkmal ist noch offen.' : `${offen} Merkmale sind noch offen.`}</b> Das PDF lässt ${offen === 1 ? 'es' : 'sie'} weg.</p><button type="button" class="text-knopf" data-offen>${offen === 1 ? 'Zum offenen Merkmal' : 'Zum ersten offenen Merkmal'}${zeichen('rechts')}</button></div>` : ''}
		<div class="mit-info"><p><b>Im PDF:</b> ${drin.join(', ')}${report.gesamt.trim() ? '' : '. Das Gesamtbild fehlt'}.</p>${info('i-pdf', 'Das PDF ist ein Abzug von jetzt. Der Report bleibt bearbeitbar.')}</div>
		${layout === 'pc' ? kupfer('PDF herunterladen', 'holen', 'data-pdf') : ''}
		<div class="mit-info"><button type="button" class="leise" data-datei>${zeichen('datei')}Report-Datei ${layout === 'pc' ? 'herunterladen' : 'weitergeben'}</button>${info('i-datei', 'Zum Weiterarbeiten an einem anderen Gerät. Die Datei enthält Namen, Texte und Standbilder, aber kein Video.')}</div>`;
}
/** Keeps the field in place while the missing name is being typed. */
let nameOffen = false;

function zeichneStation() {
	const flaeche = $('stationsflaeche');
	const pc = layout === 'pc';
	const bewerten = station === 'bewerten';
	$('titel-fenster').hidden = !bewerten;
	flaeche.hidden = bewerten;
	$('spalte').hidden = !bewerten;
	$('pdf-knopf').hidden = station !== 'teilen';
	const blattreiter = $('blattreiter');
	blattreiter.hidden = bewerten;
	const band = $('band');
	band.hidden = !(voll || nurLesen);
	if (!band.hidden) band.innerHTML = bandHtml();
	$('kein-video').innerHTML = report.video ? '' : `<p><b>${ohneVideo()}</b>${report.fehlt ? ` <span>${sicher(fehltText())}</span>` : ''}</p>${nurLesen ? '' : '<button type="button" data-videowahl>Video wählen</button>'}${pc && !nurLesen ? '<p class="zieh">Oder zieh es in dieses Fenster.</p>' : ''}`;
	$('pdf-halter').hidden = station !== 'teilen';
	$('pdf-halter').innerHTML = station === 'teilen' ? pdfHtml() : '';
	if (bewerten) {
		flaeche.innerHTML = '';
		return;
	}
	const teile = { angaben: angabenHtml, gesamt: gesamtHtml, massnahmen: massnahmenHtml, fehler: () => (pc ? raengeHtml() + `<div class="kandidatenplatz">${kandidatenHtml()}</div>` : `<div class="kandidatenplatz">${kandidatenHtml()}</div>${raengeHtml()}`) };
	if (station === 'teilen') {
		blattreiter.innerHTML = '<h2>PDF und Report-Datei</h2><button type="button" class="text-knopf" data-vorschau>Ansehen</button>';
		flaeche.innerHTML = `<div class="teil teilen">${teilenHtml()}</div>`;
	} else {
		blattreiter.innerHTML = REITER[station].map(([id, text]) => `<button type="button" role="tab" aria-selected="${reiter[station] === id}" data-reiter="${id}">${text}</button>`).join('');
		flaeche.innerHTML = REITER[station]
			.filter(([id]) => pc || reiter[station] === id)
			.map(([id, text]) => `<div class="teil ${id}">${pc && id !== 'gesamt' ? `<h2>${text}</h2>` : ''}${teile[id]()}</div>`)
			.join('');
	}
}

function zeichneSeite() {
	const start = station === 'start';
	app.dataset.station = station;
	$('stationsflaeche').classList.remove('ruhig');
	$('start').hidden = !start;
	$('report').hidden = start;
	if (start) {
		zeichneStart();
		return;
	}
	zeichneStation();
	zeichneStand();
}

/* ---------- Actions inside the stations ---------- */

function nachFeld(e) {
	const { feld, massnahme } = e.target.dataset;
	if (feld) report[feld] = feld === 'datum' ? vonIso(e.target.value) : e.target.value;
	else if (massnahme) report.massnahmen[massnahme] = e.target.value;
	else if (e.target.name === 'disziplin') report.disziplin = e.target.value;
	else return;
	beruehre();
	zeichneKopf();
	if (station !== 'teilen') return;
	$('pdf-halter').innerHTML = pdfHtml();
	// The warning goes with the first letter; the field stays until the PDF is on its way.
	e.target.closest('.meldung').classList.toggle('erledigt', !!report.wer.trim());
}
$('stationsflaeche').addEventListener('input', nachFeld);
$('stationsflaeche').addEventListener('focusin', (e) => (nameOffen = station === 'teilen' && e.target.dataset.feld === 'wer'));
$('stationsflaeche').addEventListener('keydown', (e) => e.key === 'Enter' && e.target.matches('input, [data-massnahme]') && (e.preventDefault(), e.target.blur()));
// What a fold-out reveals comes into view.
$('stationsflaeche').addEventListener('toggle', (e) => e.target.open && e.target.scrollIntoView({ block: 'nearest', behavior: RUHE.matches ? 'auto' : 'smooth' }), true);

let perTaste = false;
/** After an action inside a station: no fade, the lists stay where they were scrolled to, the focus stays near. */
function neuZeichnen(ruhig = true) {
	const flaeche = $('stationsflaeche');
	const rollt = () => [flaeche, flaeche.querySelector('.kandidatenplatz')];
	const oben = rollt().map((e) => e?.scrollTop);
	const knoepfe = () => [...flaeche.querySelectorAll('button:not(:disabled)')];
	const n = perTaste ? knoepfe().indexOf(document.activeElement) : -1;
	zeichneStation();
	zeichneStand();
	masse();
	flaeche.classList.toggle('ruhig', ruhig);
	if (!ruhig) return;
	rollt().forEach((e, i) => e && (e.scrollTop = oben[i]));
	if (n >= 0) knoepfe()[Math.min(n, knoepfe().length - 1)]?.focus({ preventScroll: true });
}
$('report').addEventListener('click', (e) => {
	const k = e.target.closest('button');
	if (!k) return;
	const d = k.dataset;
	perTaste = e.detail === 0;
	const warWeg = entfernt;
	entfernt = null;
	if ('info' in d) {
		const text = $(d.info);
		text.hidden = !text.hidden;
		k.setAttribute('aria-expanded', String(!text.hidden));
		if (!text.hidden) text.scrollIntoView({ block: 'nearest' });
	} else if (d.reiter) {
		reiter[station] = d.reiter;
		neuZeichnen(false);
	} else if ('videowahl' in d) $('waehler').click();
	else if ('freigeben' in d) oeffneSpeicher();
	else if ('videoweg' in d) {
		frageNach('Video entfernen?', `${sicher(report.video.name)} wird von diesem Gerät gelöscht. Eingaben und Standbilder bleiben.`, 'Video entfernen', () => {
			report.fehlt = { name: report.video.name, dauer: dauerText(), weg: true };
			setzeVideo(null);
		});
	} else if (d.rangNeu) {
		setzeRaenge([...raengeVon(), Number(d.rangNeu)]);
		sage(`Rang ${report.raenge.length}`);
	} else if (d.heraus) {
		setzeRaenge(raengeVon().filter((_, n) => n !== Number(d.heraus)));
	} else if (d.hoch) {
		const n = Number(d.hoch);
		tauscheRang(n, n - 1);
	} else if ('massnahmeNeu' in d) {
		report.massnahmen.push('');
		neuZeichnen();
		document.querySelector(`[data-massnahme="${report.massnahmen.length - 1}"]`).focus();
	} else if (d.massnahmeWeg) {
		const n = Number(d.massnahmeWeg);
		const [text] = report.massnahmen.splice(n, 1);
		if (text.trim()) entfernt = { n, text };
		neuZeichnen();
	} else if ('massnahmeZurueck' in d) {
		report.massnahmen.splice(warWeg.n, 0, warWeg.text);
		neuZeichnen();
	} else if ('vorschau' in d) oeffneVorschau();
	else if ('offen' in d) {
		jetzt = naechsteOffene(-1);
		geh('bewerten');
	} else if ('pdf' in d || k.id === 'pdf-knopf') gibWeiter('pdf');
	else if ('datei' in d) gibWeiter('datei');
});

/** The draft makes no report file; one sentence is enough to try the share sheet. */
function platzhalterDatei(name, was) {
	const satz = 'Platzhalter aus dem Entwurf von Coachreport';
	if (was !== 'pdf') return new File([satz], name, { type: 'text/plain' });
	const inhalt = `BT /F1 18 Tf 60 760 Td (${satz}) Tj ET`;
	const teile = [
		'<</Type/Catalog/Pages 2 0 R>>',
		'<</Type/Pages/Kids[3 0 R]/Count 1>>',
		'<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</Font<</F1 5 0 R>>>>/Contents 4 0 R>>',
		`<</Length ${inhalt.length}>>stream\n${inhalt}\nendstream`,
		'<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>'
	];
	let pdf = '%PDF-1.4\n';
	const orte = teile.map((t, i) => {
		const ort = pdf.length;
		pdf += `${i + 1} 0 obj${t}endobj\n`;
		return `${String(ort).padStart(10, '0')} 00000 n \n`;
	});
	const start = pdf.length;
	pdf += `xref\n0 6\n0000000000 65535 f \n${orte.join('')}trailer<</Size 6/Root 1 0 R>>\nstartxref\n${start}\n%%EOF`;
	return new File([pdf], name, { type: 'application/pdf' });
}

function gibWeiter(was) {
	nameOffen = false;
	neuZeichnen();
	const teil = report.wer.trim().normalize('NFD').replace(/[^A-Za-z ]/g, '').replace(/ +/g, '-');
	const datei = `Report${teil ? `-${teil}` : ''}-${isoVon(report.datum)}${was === 'pdf' ? '.pdf' : '.coachreport.txt'}`;
	const gabe = layout !== 'pc' && platzhalterDatei(datei, was);
	const teilt = gabe && !!navigator.canShare?.({ files: [gabe] });
	const satz = layout === 'pc' ? `<b>Download gestartet:</b> ${datei}. Du findest die Datei bei den Downloads des Browsers.` : `<b>${datei} ist fertig.</b>${teilt ? '' : ' Nur im Entwurf: Unter dieser Adresse öffnet der Browser kein Teilen-Menü.'}`;
	if (teilt) navigator.share({ files: [gabe] }).catch(() => {});
	$('ergebnis').innerHTML = `<div class="meldung gut">${zeichen('haken')}<p>${satz}</p></div>`;
	$('ergebnis').scrollIntoView({ block: 'nearest' });
}

function setzeRaenge(liste) {
	report.raenge = liste;
	beruehre();
	neuZeichnen();
}
function tauscheRang(von, nach) {
	const liste = raengeVon();
	const [i] = liste.splice(von, 1);
	liste.splice(nach, 0, i);
	setzeRaenge(liste);
	sage(`Jetzt Rang ${nach + 1}`);
}
{
	// Dragging a rank at its grip; the others make room before the finger lets go.
	let z = null;
	const flaeche = $('stationsflaeche');
	flaeche.addEventListener('pointerdown', (e) => {
		const griff = e.target.closest('[data-griff]');
		if (!griff || z || e.button) return;
		const zeilen = [...document.querySelectorAll('.rang[data-rang]')];
		const zeile = griff.closest('.rang');
		const von = zeilen.indexOf(zeile);
		z = { id: e.pointerId, y: e.clientY, zeilen, zeile, von, nach: von, kasten: zeilen.map((x) => x.getBoundingClientRect()) };
		flaeche.setPointerCapture(e.pointerId);
		zeile.classList.add('gezogen');
	});
	flaeche.addEventListener('pointermove', (e) => {
		if (!z || e.pointerId !== z.id) return;
		const dy = e.clientY - z.y;
		const k = z.kasten;
		const eigen = k[z.von];
		z.zeile.style.transform = `translateY(${klemme(dy, k[0].top - eigen.top, k.at(-1).bottom - eigen.bottom)}px)`;
		const mitte = eigen.top + eigen.height / 2 + dy;
		z.nach = z.von;
		k.forEach((r, n) => {
			if (n < z.von && mitte < r.top + r.height / 2) z.nach = Math.min(z.nach, n);
			if (n > z.von && mitte > r.top + r.height / 2) z.nach = Math.max(z.nach, n);
		});
		z.zeilen.forEach((x, n) => {
			if (n === z.von) return;
			const weg = n > z.von && n <= z.nach ? -eigen.height : n < z.von && n >= z.nach ? eigen.height : 0;
			x.style.transform = weg ? `translateY(${weg}px)` : '';
		});
	});
	const ende = (e, abbruch) => {
		if (!z || e.pointerId !== z.id) return;
		const { von, nach } = z;
		z = null;
		if (!abbruch && von !== nach) tauscheRang(von, nach);
		else neuZeichnen();
	};
	flaeche.addEventListener('pointerup', (e) => ende(e, false));
	flaeche.addEventListener('pointercancel', (e) => ende(e, true));
}

function setzeVideo(v) {
	beruehre();
	report.video = v;
	if (v) report.fehlt = null;
	report.stelle = 0;
	report.kopie = null;
	ladeVideo();
	zeichneReihen();
	zeichneSeite();
	masse();
	zeigeWahlVideo();
}

/* ---------- Preview of the first PDF page; always light ---------- */

function pdfHtml() {
	const b = aktive().filter((i) => stand[i].wert);
	let gruppe = '';
	const merkmale = b
		.map((i) => {
			const neu = gruppeVon(i) !== gruppe ? `<h3>${(gruppe = gruppeVon(i))}</h3>` : '';
			const s = stand[i];
			return `${neu}<div class="p-merkmal"><b>${MERKMALE[i][1]}</b><i data-s="${s.wert}">${STUFEN[s.wert].toLowerCase()}</i>${s.hinweis ? `<p>${sicher(s.hinweis)}</p>` : ''}${s.bilder.length ? `<p class="p-bilder">${s.bilder.map((x) => `<img src="${x.url}" alt="">`).join('')}</p>` : ''}</div>`;
		})
		.join('');
	const angaben = [['Fahraufgabe', report.aufgabe], ['Disziplin', report.disziplin], ['Datum', report.datum], ['Coach', report.coach]];
	const liste = (titel, zeilen) => (zeilen.length ? `<h3>${titel}</h3><ol>${zeilen.map((z, n) => `<li><span>${n + 1}</span>${z}</li>`).join('')}</ol>` : '');
	return `<div class="pdf"><div class="p-kopf"><span>Coachreport</span><span>${report.datum}</span></div>
		<h2>Report${report.wer.trim() ? ` für ${sicher(report.wer.trim())}` : ''}</h2>
		<dl>${angaben.map(([a, w]) => `<div><dt>${a}</dt><dd>${sicher(w) || '&nbsp;'}</dd></div>`).join('')}</dl>
		${report.gesamt.trim() ? `<p class="p-gesamt">${sicher(report.gesamt)}</p>` : ''}
		${merkmale}
		${liste('Fehler', raengeVon().map((i) => MERKMALE[i][2]))}
		${liste('Korrekturmaßnahmen', report.massnahmen.filter((m) => m.trim()).map(sicher))}</div>`;
}
/** The whole PDF: as wide as the screen, or enlarged and movable in every direction. */
function oeffneVorschau() {
	zeigeBogen('So sieht das PDF aus', (platz) => {
		platz.innerHTML = `<div class="rollen vorschau">${pdfHtml()}</div><div class="vorschau-fuss"><button type="button" class="leise voll" data-lupe>Größer</button></div>`;
		const rolle = platz.querySelector('.vorschau');
		rolle.style.setProperty('--pk', rolle.clientWidth / 595);
	});
}
$('pdf-halter').addEventListener('click', () => layout === 'hand' && oeffneVorschau());
/** On the phone the sheet covers the lower part of the page, on the PC the stage scrolls. */
function legePdf(breite) {
	const k = layout === 'pc' ? Math.min(breite / 595, 1.2) : breite / 595;
	const halter = $('pdf-halter');
	halter.style.setProperty('--pk', k);
	halter.style.setProperty('--px', `${((layout === 'pc' ? M_sw() : app.clientWidth) - 595 * k) / 2}px`);
	halter.style.setProperty('--py', '14px');
}
const M_sw = () => app.clientWidth - Math.round(klemme(app.clientWidth / 3, 400, 480));

/* ---------- Going from page to page; every station has its address ---------- */

const adresse = (ziel, r) => (ziel === 'start' ? '#start' : `#${ziel}/${r.id}`);
function geh(ziel, r = report, ersetze = false) {
	const tiefe = history.state?.tiefe ?? 0;
	// Home is always the first entry, so the back button never leads into a report that was closed.
	if (ziel === 'start' && tiefe && !ersetze) {
		// Opened through a link, the first entry is a station; it turns into the start page.
		danach = () => station !== 'start' && geh('start', null, true);
		return void history.go(-tiefe);
	}
	if (ersetze || ziel === 'start') history.replaceState({ tiefe }, '', adresse(ziel, r));
	else history.pushState({ tiefe: tiefe + 1 }, '', adresse(ziel, r));
	zeige(ziel, r);
}
function zeige(ziel, r) {
	halte();
	schliesseWechsel();
	if (document.activeElement !== document.body) document.activeElement.blur();
	if (report && video.currentTime) report.stelle = video.currentTime;
	if (ziel === 'start' || !r) {
		station = 'start';
		video.pause();
		zeichneSeite();
		masse();
		document.title = 'Coachreport';
		return;
	}
	const anderer = r !== report;
	const warStart = station === 'start';
	if (anderer) {
		report = r;
		stand = r.stand;
		gross = false;
		video.pause();
	}
	if (anderer || (warStart && ziel === 'bewerten')) {
		const offen = aktive().find((i) => stand[i].wert === null);
		jetzt = offen ?? aktive()[0];
	}
	nurLesen = !!r.lesen;
	station = ziel;
	nameOffen = false;
	$('angebot').hidden = true;
	if (anderer || warStart) app.classList.add('starr');
	ladeVideo();
	zeichneReihen();
	zeichneSeite();
	masse();
	void app.offsetHeight;
	app.classList.remove('starr');
	zeigeWahlVideo();
	document.title = `${NAMEN[ziel]}, ${name(r)}`;
	sage(NAMEN[ziel]);
}
let danach = null;
addEventListener('popstate', () => {
	if (!history.state?.bogen) versteckeBogen();
	else if (auswahl && !history.state.auswahl) {
		const { zurueck: f } = auswahl;
		auswahl = null;
		f();
	}
	const [ziel, id] = location.hash.slice(1).split('/');
	const r = reports.find((x) => x.id === id);
	const gemeint = STATIONEN.includes(ziel) && r ? ziel : 'start';
	if (gemeint !== station || (r && r !== report)) zeige(gemeint, r);
	const f = danach;
	danach = null;
	f?.();
	// „#start“ names an element, so Chrome drops the focus right after going back to it.
	const hier = document.activeElement;
	setTimeout(() => document.activeElement === document.body && hier.isConnected && hier.focus({ preventScroll: true }));
});
$('schliessen').onclick = () => geh('start');
$('zum-fazit').onclick = () => geh('fazit');
$('drehen-zurueck').onclick = () => geh('bewerten');

/* ---------- Sheets from below, on the PC in the middle ---------- */

let zurueck = null;

function zeigeBogen(titel, zeichne) {
	halte();
	video.pause();
	const bogen = $('bogen');
	const warOffen = !bogen.hidden && !bogen.classList.contains('unten');
	if (!warOffen) {
		zurueck = document.activeElement;
		history.pushState({ bogen: true, tiefe: (history.state?.tiefe ?? 0) + 1 }, '');
	}
	ordneSteuer();
	$('bogen-titel').textContent = titel;
	bogen.hidden = $('schleier').hidden = false;
	if (!warOffen) {
		bogen.classList.add('unten');
		$('schleier').classList.add('unten');
	}
	zeichne($('bogen-inhalt'));
	void bogen.offsetHeight;
	bogen.classList.remove('unten');
	$('schleier').classList.remove('unten');
	$('report').inert = $('start').inert = true;
	$('bogen-titel').focus({ preventScroll: true });
}
function versteckeBogen() {
	const bogen = $('bogen');
	auswahl = null;
	if (bogen.hidden || bogen.classList.contains('unten')) return;
	bogen.style.transform = '';
	bogen.classList.add('unten');
	$('schleier').classList.add('unten');
	$('report').inert = $('start').inert = false;
	if (zurueck?.isConnected) zurueck.focus({ preventScroll: true });
	setTimeout(
		() => {
			if (!bogen.classList.contains('unten')) return;
			ordneSteuer();
			bogen.hidden = $('schleier').hidden = true;
		},
		RUHE.matches ? 0 : 260
	);
}
/** Closes and then does `f`, once the history entry of the sheet is gone. */
function schliesseBogen(f = null) {
	versteckeBogen();
	if (!history.state?.bogen) return void f?.();
	danach = f;
	history.go(history.state.auswahl ? -2 : -1);
}
function frageNach(titel, text, ja, tun, nein = 'Behalten') {
	zeigeBogen(titel, (platz) => {
		platz.innerHTML = `<div class="frage"><p>${text}</p><div><button type="button" data-nein>${nein}</button><button type="button" class="loeschen" data-ja>${ja}</button></div></div>`;
		platz.querySelector('[data-ja]').onclick = () => schliesseBogen(tun);
		platz.querySelector('[data-nein]').onclick = () => schliesseBogen();
	});
}

/* ---------- Choosing the features: the same list for a new report and for the open one ---------- */

let auswahl = null;
/** `uebernimm` gets every choice with at least one feature; back, by button or gesture, leads to `zurueck`. */
function zeigeAuswahl({ aus, stufen = [], uebernimm, zurueck }) {
	auswahl = { aus: [...aus], uebernimm, zurueck };
	history.pushState({ bogen: true, auswahl: true, tiefe: history.state.tiefe + 1 }, '');
	$('bogen-titel').textContent = 'Merkmale wählen';
	$('bogen-inhalt').innerHTML = `
		<div class="liste-kopf"><h3 id="gewaehlt" role="status"></h3></div>
		<div class="rollen"><ul class="liste">${MERKMALE.map((_, i) => `<li><button type="button" role="checkbox" data-aus="${i}"><span class="kasten">${zeichen('haken')}</span><span class="name">${kurzVon(i)}</span>${stufen[i] ? `<span class="stufe">${STUFEN[stufen[i]]}</span>` : ''}</button></li>`).join('')}</ul></div>
		<div class="auswahl-fuss"><button type="button" class="leise" data-alle>Alle</button><button type="button" class="leise" data-keines>Keines</button><button type="button" class="tinte" data-gewaehlt>Fertig</button></div>`;
	zeichneAuswahl();
	$('bogen-titel').focus({ preventScroll: true });
}
function zeichneAuswahl() {
	const n = auswahl.aus.filter((a) => !a).length;
	$('gewaehlt').textContent = `${n} von ${MERKMALE.length} gewählt`;
	for (const k of $('bogen-inhalt').querySelectorAll('[data-aus]')) k.ariaChecked = String(!auswahl.aus[k.dataset.aus]);
	if (n) auswahl.uebernimm([...auswahl.aus]);
}
function waehleMerkmale() {
	let verdraengt = false;
	zeigeAuswahl({
		aus: stand.map((s) => s.aus),
		stufen: stand.map((s) => s.wert),
		uebernimm: (aus) => {
			if (stand.every((s, i) => s.aus === aus[i])) return;
			beruehre();
			stand.forEach((s, i) => (s.aus = aus[i]));
			verdraengt ||= stand[jetzt].aus;
			if (verdraengt) jetzt = aktive().find((i) => stand[i].wert === null) ?? aktive()[0];
			zeichneReihen();
			zeichneSeite();
		},
		zurueck: () => {
			zeichneInhalt();
			$('bogen-inhalt').querySelector('[data-waehlen]').focus({ preventScroll: true });
		}
	});
}

function zeichneInhalt() {
	$('bogen-titel').textContent = report.wer.trim() ? `Report von ${report.wer.trim()}` : 'Report ohne Namen';
	const { bewertet, alle } = zahlen(stand);
	const zeile = {
		fahrt: report.wer.trim() ? 'ausgefüllt' : 'Name fehlt',
		bewerten: `${bewertet} von ${alle}`,
		fazit: raengeVon().length ? mehrzahl(raengeVon().length, 'Fehler', 'Fehler') : 'leer',
		teilen: 'PDF, Datei'
	};
	$('bogen-inhalt').innerHTML = `
		<nav class="stationen" aria-label="Stationen">${STATIONEN.map((s) => `<button type="button" data-station="${s}"${s === station ? ' aria-current="page"' : ''}><b>${NAMEN[s]}</b><span>${zeile[s]}</span></button>`).join('')}</nav>
		<div class="liste-kopf"><h3>Merkmale</h3>${nurLesen ? '' : '<button type="button" data-waehlen>Merkmale wählen</button>'}</div>
		<div class="rollen">
			<ul class="liste">${MERKMALE.map((_, i) => merkmalZeile(i)).join('')}</ul>
			<div class="schluss">
				<button type="button" data-station="start">Zur Startseite</button>
				${nurLesen ? '' : '<button type="button" class="loeschen" data-loeschen>Report löschen</button>'}
				${mitLeiste() ? '' : '<button type="button" data-entwurf>Entwurf einstellen</button>'}
			</div>
		</div>`;
}
function oeffneInhalt() {
	zeigeBogen('', () => {
		zeichneInhalt();
		// Opens at the current feature, two rows of context above it, never in the middle of a row.
		const zeilen = [...document.querySelectorAll('.rollen .liste li')];
		const n = zeilen.findIndex((z) => z.querySelector('[aria-current]'));
		document.querySelector('.rollen').scrollTop = zeilen[Math.max(0, n - 2)].offsetTop;
	});
}
$('inhalt-knopf').onclick = $('kopf-inhalt').onclick = $('sp-stand').onclick = oeffneInhalt;
$('sp-liste').addEventListener('click', (e) => {
	const k = e.target.closest('[data-zu]');
	if (k) wechsle(Number(k.dataset.zu));
});

const NOCH_NICHT = {
	installieren: ['Installieren', 'Installiert startet Coachreport ohne Browserleiste und auch ohne Netz. Der Browser löscht Reports dann seltener, wenn der Platz knapp wird.'],
	ueber: ['Über', 'Was die App ist, ihre Version, die Rechteinhaber und die Lizenzen. Der Text der heutigen Seite bleibt.'],
	impressum: ['Impressum', 'Die Angaben des Betreibers. Der Text der heutigen Seite bleibt.'],
	datenschutz: ['Datenschutz', 'Der Text der heutigen Seite bleibt.']
};
function oeffneMenue() {
	zeigeBogen('Menü', (platz) => {
		const wahl = merkeWahl.schema;
		platz.innerHTML = `<div class="rollen menue"><button type="button" data-text="impressum">Impressum</button><button type="button" data-text="datenschutz">Datenschutz</button><button type="button" data-text="ueber">Über</button>
			${mitLeiste() ? '' : '<button type="button" data-entwurf>Entwurf einstellen</button>'}
			<button type="button" data-feedback>Feedback geben</button><button type="button" data-text="installieren">Installieren</button>
			<button type="button" data-speicher>Speicher<span>${belegt(summeMb())} belegt</span></button>
			<fieldset class="wahl-feld"><legend>Schema</legend>${[['geraet', 'Gerät'], ['hell', 'Hell'], ['dunkel', 'Dunkel']].map(([w, t]) => `<label><input type="radio" name="schema-menue" value="${w}"${w === wahl ? ' checked' : ''}><span>${t}</span></label>`).join('')}</fieldset></div>`;
	});
}
function oeffneSpeicher() {
	zeigeBogen('Speicher', (platz) => {
		const zeilen = reports.filter((r) => r.video).sort((a, b) => b.video.mb - a.video.mb);
		platz.innerHTML = `<div class="rollen speicher"><p><b>${belegt(summeMb())}</b> belegt, fast alles davon sind Videos. Entfernst du eines, bleiben Bewertung und Standbilder.</p>
			<ul>${zeilen.map((r) => `<li><span><b>${sicher(name(r))}</b><span>${r.datum}, ${belegt(r.video.mb)}</span></span><button type="button" class="leise" data-raus="${r.id}">Video entfernen</button></li>`).join('')}</ul></div>`;
	});
}
/** What the sheet „Neuer Report“ holds until the report begins. */
let neu = null;
function oeffneNeu() {
	neu = { disziplin: reports[0]?.disziplin ?? '', aus: MERKMALE.map(() => false) };
	zeigeBogen('Neuer Report', zeichneNeu);
}
function zeichneNeu() {
	const alle = MERKMALE.length;
	const n = neu.aus.filter((a) => !a).length;
	$('bogen-titel').textContent = 'Neuer Report';
	$('bogen-inhalt').innerHTML = `<div class="neu">${disziplinHtml(neu.disziplin)}
			<button type="button" class="wahl-zeile" data-neu-waehlen><span>${n === alle ? `Alle ${alle} Merkmale` : `${n} von ${alle} Merkmalen`}</span><b>Ändern</b></button>
			<p class="satz" id="neu-satz">Filme nur Personen, die einverstanden sind.</p>
			<div class="knopfpaar"><button type="button" class="leise" data-ohne>Ohne Video beginnen</button><button type="button" class="leise" data-laden>Report-Datei laden</button></div>
			${kupfer('Video wählen', 'video', 'data-waehle')}
			<button type="button" class="text-knopf entwurf" data-platzhalter>Nur im Entwurf: Platzhalter statt eigenem Video</button></div>`;
}
const gewaehlteDisziplin = () => $('bogen-inhalt').querySelector('[name="disziplin"]:checked')?.value;
function mitDisziplin(f) {
	if (gewaehlteDisziplin()) return f();
	$('neu-satz').innerHTML = '<b class="fehler">Wähle zuerst die Disziplin.</b>';
	$('bogen-inhalt').querySelector('[name="disziplin"]').focus();
}
function beginne(v, disziplin) {
	const r = neuerReport({ video: v, disziplin, aufgabe: reports[0]?.aufgabe ?? '' });
	r.stand.forEach((s, i) => (s.aus = neu.aus[i]));
	reports.unshift(r);
	schliesseBogen(() => {
		geh('bewerten', r);
		if (!v) return;
		video.play().catch(() => {});
		kopiere(r);
	});
}
/** The copy into the storage of the device goes on while the coach already rates. */
function kopiere(r, start = 0, takt = 220) {
	r.kopie = start;
	const t = setInterval(() => {
		if (!reports.includes(r) || r.kopie === null) return clearInterval(t);
		r.kopie += 4;
		if (r.kopie >= 100) r.kopie = null;
		if (report === r && station !== 'start') zeichneKopf();
	}, takt);
}
function ausDatei(datei) {
	return { art: 'eigen', url: URL.createObjectURL(datei), name: datei.name, dauer: '', mb: Math.max(1, Math.round(datei.size / 1e6)) };
}
// With video types alone, Chrome on Android opens the photo picker, whose files it often cannot read.
// A type that is no medium makes it offer „Dateien“ instead (as `videoAccept` does in the app).
if (/Android/.test(navigator.userAgent)) for (const id of ['waehler', 'datei']) $(id).accept = 'video/*,.mp4,.mov,.m4v,.webm,application/octet-stream';
let fuerNeu = '';
$('waehler').onchange = (e) => {
	const [datei] = e.target.files;
	e.target.value = '';
	if (!datei) return;
	if (fuerNeu) beginne(ausDatei(datei), fuerNeu);
	else if (report) {
		setzeVideo(ausDatei(datei));
		kopiere(report);
	}
	fuerNeu = '';
};

for (const art of ['dragover', 'drop']) {
	schirm.addEventListener(art, (e) => {
		e.preventDefault();
		const datei = art === 'drop' && [...e.dataTransfer.files].find((f) => f.type.startsWith('video/'));
		if (!datei || station === 'start' || nurLesen) return;
		setzeVideo(ausDatei(datei));
		kopiere(report);
	});
}

$('bogen-inhalt').addEventListener('click', (e) => {
	const k = e.target.closest('button');
	if (!k || k.closest('.steuer, .frage')) return;
	const d = k.dataset;
	if ('lupe' in d) {
		const rolle = $('bogen-inhalt').querySelector('.vorschau');
		const gross = rolle.classList.toggle('gross');
		k.textContent = gross ? 'Kleiner' : 'Größer';
	} else if (d.zu) schliesseBogen(() => (station === 'bewerten' ? wechsle(Number(d.zu)) : ((jetzt = Number(d.zu)), geh('bewerten'))));
	else if (d.aus) {
		auswahl.aus[d.aus] = !auswahl.aus[d.aus];
		zeichneAuswahl();
	} else if ('alle' in d || 'keines' in d) {
		auswahl.aus.fill('keines' in d);
		zeichneAuswahl();
	} else if ('gewaehlt' in d) {
		if (auswahl.aus.includes(false)) history.back();
		else $('gewaehlt').innerHTML = '<b class="fehler">Wähle mindestens ein Merkmal.</b>';
	} else if ('waehlen' in d) waehleMerkmale();
	else if ('neuWaehlen' in d) {
		neu.disziplin = gewaehlteDisziplin() ?? '';
		zeigeAuswahl({
			aus: neu.aus,
			uebernimm: (aus) => (neu.aus = aus),
			zurueck: () => {
				zeichneNeu();
				$('bogen-inhalt').querySelector('[data-neu-waehlen]').focus({ preventScroll: true });
			}
		});
	} else if ('entwurf' in d) {
		$('bogen-titel').textContent = 'Entwurf einstellen';
		$('bogen-inhalt').innerHTML = '';
		$('bogen-inhalt').append($('steuer'));
	} else if ('loeschen' in d) {
		frageNach('Report löschen?', `Der Report von ${sicher(name(report))} wird mit Video, Standbildern und allen Eingaben von diesem Gerät gelöscht. Das lässt sich nicht rückgängig machen.`, 'Report löschen', () => {
			reports = reports.filter((r) => r !== report);
			geh('start');
			report = null;
		});
	} else if (d.station) schliesseBogen(() => d.station !== station && geh(d.station));
	else if (d.text) {
		const [titel, text] = NOCH_NICHT[d.text];
		zeigeBogen(titel, (platz) => (platz.innerHTML = `<div class="frage"><p>${text}</p></div>`));
	} else if ('feedback' in d) {
		zeigeBogen('Feedback geben', (platz) => (platz.innerHTML = '<div class="neu"><div class="feldblock"><label for="fb">Dein Feedback</label><textarea id="fb"></textarea></div><div class="feldblock"><label for="fn">Name (freiwillig)</label><input id="fn" autocomplete="off"></div><p class="satz">Gesendet werden Text, Name, Seite und Version, nichts aus deinen Reports.</p><button type="button" class="tinte" data-zu-machen>Senden</button></div>'));
	} else if ('speicher' in d) oeffneSpeicher();
	else if (d.raus) {
		const r = reports.find((x) => x.id === d.raus);
		if (!('sicher' in d)) {
			k.dataset.sicher = '';
			k.className = 'weg';
			k.textContent = 'Wirklich entfernen';
			return;
		}
		r.fehlt = { name: r.video.name, dauer: r.video.dauer || '0:11', weg: true };
		voll = false;
		if (r === report && station !== 'start') setzeVideo(null);
		else r.video = null;
		oeffneSpeicher();
		zeichneSeite();
	} else if ('ohne' in d) mitDisziplin(() => beginne(null, gewaehlteDisziplin()));
	else if ('waehle' in d) {
		mitDisziplin(() => {
			fuerNeu = gewaehlteDisziplin();
			$('waehler').click();
		});
	} else if ('platzhalter' in d) mitDisziplin(() => beginne({ ...VIDEOS[merkeWahl.video] }, gewaehlteDisziplin()));
	else if ('laden' in d) $('neu-satz').innerHTML = 'Im Entwurf ohne Wirkung. Die App übernimmt hier einen Report von einem anderen Gerät, ohne Video.';
	else schliesseBogen();
});
$('bogen-inhalt').addEventListener('change', (e) => e.target.name === 'schema-menue' && waehle('schema', e.target.value));
/** Out of the list of features every way of closing leads one level back, so no choice is lost. */
function eineEbeneZurueck() {
	if (!auswahl) return schliesseBogen();
	$('bogen').style.transform = '';
	history.back();
}
$('schleier').onclick = $('bogen-zu').onclick = eineEbeneZurueck;
document.addEventListener('keydown', (e) => e.key === 'Escape' && !$('bogen').hidden && eineEbeneZurueck());
{
	let y = null;
	const kopf = $('bogen-kopf');
	kopf.addEventListener('pointerdown', (e) => {
		if (e.target.closest('button') || layout === 'pc') return;
		y = e.clientY;
		kopf.setPointerCapture(e.pointerId);
		$('bogen').style.transition = 'none';
	});
	kopf.addEventListener('pointermove', (e) => y !== null && ($('bogen').style.transform = `translateY(${Math.max(0, e.clientY - y)}px)`));
	const ende = (e, abbruch) => {
		if (y === null) return;
		const weg = e.clientY - y;
		y = null;
		$('bogen').style.transition = '';
		void $('bogen').offsetHeight;
		if (!abbruch && weg > 80) eineEbeneZurueck();
		else $('bogen').style.transform = '';
	};
	kopf.addEventListener('pointerup', (e) => ende(e, false));
	kopf.addEventListener('pointercancel', (e) => ende(e, true));
}

/* ---------- Controls of the draft ---------- */

const merkeWahl = {
	schema: merke('schema', 'geraet'),
	auto: auto ? 'an' : 'aus',
	video: frage.get('video') ?? 'hoch',
	zustand: frage.get('zustand') ?? 'normal',
	ansicht: frage.get('ansicht') ?? 'pc'
};

/** One set of controls: a bar above the app on a wide window, inside a sheet on a real phone. */
function ordneSteuer() {
	const leiste = mitLeiste();
	document.body.classList.toggle('mit-leiste', leiste);
	schirm.dataset.ansicht = leiste ? merkeWahl.ansicht : 'pc';
	if (leiste || $('steuerplatz').contains($('steuer')) === false) $('steuerplatz').append($('steuer'));
}
function setzeSchema() {
	const wahl = merkeWahl.schema;
	const dunkel = wahl === 'dunkel' || (wahl === 'geraet' && DUNKEL.matches);
	document.documentElement.dataset.schema = dunkel ? 'dunkel' : 'hell';
	document.querySelector('meta[name="theme-color"]').content = dunkel ? '#14181c' : '#ffffff';
}
function zeigeWahl() {
	for (const [n, w] of Object.entries(merkeWahl)) {
		const wahl = $('steuer').querySelector(`select[name="${n}"]`);
		if (wahl) wahl.value = w;
		const punkt = $('steuer').querySelector(`input[name="${n}"][value="${w}"]`);
		if (punkt) punkt.checked = true;
	}
}
function zeigeWahlVideo() {
	for (const p of $('steuer').querySelectorAll('input[name="video"]')) p.checked = report?.video?.art === p.value;
}
function waehle(n, wert) {
	merkeWahl[n] = wert;
	if (n === 'schema' || n === 'auto') localStorage.setItem(`entwurf-${n}`, wert);
	if (n === 'schema') setzeSchema();
	if (n === 'auto') auto = wert === 'an';
	if (n === 'ansicht') ordneSteuer();
	if (n === 'video') {
		if (report && station !== 'start') setzeVideo({ ...VIDEOS[wert] });
		else for (const r of reports) r.video = { ...VIDEOS[wert] };
	}
	if (n === 'zustand') setzeZustand(wert);
	zeigeWahl();
	if (report && station !== 'start') zeigeWahlVideo();
}
$('steuer').addEventListener('change', (e) => {
	if (e.target.name in merkeWahl) waehle(e.target.name, e.target.value);
});
$('datei').onchange = (e) => {
	const [datei] = e.target.files;
	e.target.value = '';
	if (!datei) return;
	if (station === 'start') geh('bewerten', reports[0] ?? (reports = [neuerReport()])[0]);
	setzeVideo(ausDatei(datei));
	$('video-meldung').textContent = 'Ein eigenes Video bleibt in diesem Browser.';
};

function setzeZustand(zustand) {
	halte();
	voll = zustand === 'voll';
	langerTitel = zustand === 'lang';
	report = null;
	gross = false;
	reports = beispielReports({ erster: 0, eins: 1, zwoelf: 12 }[zustand] ?? 5);
	const r = reports[0];
	if (r && frage.has('video')) r.video = { ...VIDEOS[frage.get('video')] };
	const mit = (n) => ((r.stand = neuerStand(n)), 'bewerten');
	const fehlt = { name: 'VID_20261222_1031.mp4', dauer: '0:11' };
	const ziel = {
		leer: () => mit(0),
		sechzehn: () => mit(16),
		fertig: () => ((r.raenge = []), mit(17)),
		lang: () => mit(5),
		kopie: () => (kopiere(r, 12, 700), 'bewerten'),
		ohne: () => ((r.video = null), 'bewerten'),
		fehlt: () => ((r.video = null), (r.fehlt = fehlt), 'bewerten'),
		voll: () => 'bewerten',
		lesen: () => ((r.lesen = true), 'bewerten'),
		namenlos: () => {
			Object.assign(r, { wer: '', stand: neuerStand(17), raenge: [4, 2], massnahmen: ['Beim Kurvenwechsel aktiv nach vorne aufrichten'] });
			return 'teilen';
		}
	}[zustand]?.();
	const oeffne = () => geh(ziel ?? 'start', r, true);
	if ($('bogen').hidden) oeffne();
	else schliesseBogen(oeffne);
}

DUNKEL.addEventListener('change', setzeSchema);
BREIT.addEventListener('change', ordneSteuer);

/* ---------- Start of the draft ---------- */

// Safari on the iPhone lays the keyboard over the page instead of shrinking it.
visualViewport?.addEventListener('resize', () => {
	const fehlt = innerHeight - visualViewport.height;
	if (!BREIT.matches && fehlt > 80 && visualViewport.scale === 1) app.style.setProperty('--hoehe', `${visualViewport.height}px`);
	else app.style.removeProperty('--hoehe');
	scrollTo(0, 0);
});

setzeSchema();
zeigeWahl();
ordneSteuer();
{
	const [ziel, nr] = (frage.get('seite') ?? '').split('.');
	const [war, id] = location.hash.slice(1).split('/');
	history.replaceState({ tiefe: 0 }, '', '#start');
	setzeZustand(merkeWahl.zustand);
	if (war) {
		const r = reports.find((x) => x.id === id);
		geh(STATIONEN.includes(war) && r ? war : 'start', r, true);
	} else if (STATIONEN.includes(ziel)) {
		geh(ziel, reports[Number(nr) || 0], true);
		if (frage.has('merkmal')) wechsle(klemme(Number(frage.get('merkmal')) - 1, 0, MERKMALE.length - 1));
	}
}
new ResizeObserver(masse).observe(app);
new ResizeObserver(masse).observe($('kopf'));
new ResizeObserver(masse).observe(schirm);
