// Data of the draft: the shipped catalogue (Ski alpin) and invented reports. No real person.
'use strict';

const STUFEN = { gruen: 'Grün', gelb: 'Gelb', orange: 'Orange', rot: 'Rot' };
const FOLGE = Object.keys(STUFEN);

// Wording from katalog/merkmale.md: short title, full wording, fault wording.
const GRUPPEN = [
	['Gesamtbild und hochwertige Kurven', 5],
	['Regulierende Grundposition', 5],
	['Körperschwerpunktverlagerungen', 3],
	['Aktionen zum Kanten', 2],
	['Aktionen zum Drehen', 2]
];
const MERKMALE = [
	['Rhythmisch und kurvenangepasst', 'Dem Kurvenverlauf angepasste, rhythmische Aktionen', 'Die Aktionen sind nicht rhythmisch dem Kurvenverlauf angepasst.'],
	['Aktionen aus den Beinen', 'Aktionen werden aus den Beinen initiiert', 'Die Aktionen werden nicht aus den Beinen initiiert.'],
	['Skienden folgen den Skispitzen', 'Die Skienden folgen der Bahn der Skispitzen', 'Die Skienden folgen nicht der Bahn der Skispitzen.'],
	['Früh nach vorne, früher Druck auf dem Außenski', 'Der Körper bewegt sich zum Kurvenwechsel nach vorne (außen) & Druckaufbau so früh wie möglich auf der Innenkante des neuen Außenskis', 'Der Körper bewegt sich zum Kurvenwechsel nicht nach vorne (außen) oder der Druck auf der Innenkante des neuen Außenskis baut sich zu spät auf.'],
	['Knie und Becken zur Kurvenmitte, Oberkörper gleicht aus', 'Knie und Becken werden ohne Verwindung seitwärts zur Kurvenmitte bewegt; der Oberkörper gleicht angemessen aus', 'Knie und Becken werden nicht ohne Verwindung zur Kurvenmitte bewegt oder der Oberkörper gleicht nicht angemessen aus.'],
	['Angemessene Beugung in Sprung-, Knie- und Hüftgelenk', 'Angemessene Beugung/Regulation im Sprung-, Knie- und Hüftgelenk', 'Die Beugung im Sprung-, Knie- und Hüftgelenk ist nicht angemessen (zu stark, zu gering oder ohne Regulation).'],
	['Ruhige Arm- und Stockarbeit', 'Ruhige, regulative Arm-/Stockarbeit (Arme seitlich vor dem Körper)', 'Die Arm-/Stockarbeit ist unruhig und nicht regulativ (Arme nicht seitlich vor dem Körper).'],
	['Oberkörper achsparallel bzw. leicht taloffen', 'Achsparallelität bzw. leicht taloffener Oberkörper entsprechend der Skistellung (je sportlicher die Fahrweise und je kleiner die Kurven, desto stärker ist der Oberkörper talwärts ausgerichtet)', 'Der Oberkörper ist nicht entsprechend der Skistellung ausgerichtet (nicht achsparallel bzw. nicht passend taloffen).'],
	['Offene, unabhängige Beinstellung', 'Offene, unabhängige Beinstellung (nachgebend regulierendes Innenbein)', 'Die Beinstellung ist nicht offen und nicht unabhängig (das Innenbein reguliert nicht nachgebend).'],
	['Grundspannung: Rumpf stabil, Beine agil', 'Regulative Grundspannung (Rumpf stabil, Beine agil)', 'Die Grundspannung ist nicht regulativ (Rumpf instabil, Beine nicht agil).'],
	['Hoch-tief', 'Hoch-tief', 'Der KSP wird nicht angemessen hoch-tief verlagert (fehlt, zu stark oder zur falschen Zeit).'],
	['Vor-zurück', 'Vor-zurück', 'Der KSP wird nicht angemessen vor-zurück verlagert (z. B. Rücklage).'],
	['Innen-außen', 'Innen-außen', 'Der KSP wird nicht angemessen zum Kurvenwechsel verlagert.'],
	['Kanten aus Füßen und Knien', 'Kantaktionen aus den Füßen/Knien', 'Die Kantaktionen erfolgen nicht angemessen aus den Füßen/Knien.'],
	['Kanten aus der Hüfte', 'Kantaktionen aus der Hüfte', 'Die Kantaktionen erfolgen nicht angemessen aus der Hüfte.'],
	['Drehen aus den Beinen', 'Drehen aus den Beinen', 'Das Drehen erfolgt nicht aus den Beinen.'],
	['Drehen aus dem ganzen Körper', 'Drehen aus dem ganzen Körper (Vorausdrehen, Gegendrehen)', 'Das Drehen erfolgt aus dem ganzen Körper (Vorausdrehen/Gegendrehen).']
];
// The longest short title of the catalogue belongs to Snowboard; the state „Längster Kurztitel“ borrows it.
const LAENGSTER = 'Situationsangepasste Beugung, Regulation im Sprunggelenk';
const BEISPIEL = ['gelb', 'gruen', 'orange', 'gelb', 'rot', 'gruen', 'gruen', 'gelb', 'gruen', 'orange', 'gelb', 'gruen', 'gelb', 'gruen', 'orange', 'gruen', 'gruen'];

const VIDEOS = {
	hoch: { art: 'hoch', url: 'platzhalter-hoch.mp4', name: 'VID_20261222_1031.mp4', dauer: '0:11', mb: 18 },
	quer: { art: 'quer', url: 'platzhalter-quer.mp4', name: 'VID_20261221_1412.mp4', dauer: '0:11', mb: 24 }
};

const LISTE = [
	['Jonna Falk', 'Kurzschwung im Steilhang', '22.12.2026', 'Ski alpin', 5, 'hoch'],
	['Levin Arndt', 'Mittlere Radien, Tempo halten', '22.12.2026', 'Ski alpin', 17, 'quer'],
	['', 'Kurze Kurven auf der Buckelpiste', '21.12.2026', 'Ski alpin', 17, 'hoch'],
	['Tarek Winter', 'Lange Kurven, geschnitten', '21.12.2026', 'Snowboard', 11, 'hoch'],
	['Mila Sommerfeld', 'Pflugkurven', '20.12.2026', 'Ski alpin', 17, 'quer'],
	['Enno Brandis', 'Kurzschwung im mittelsteilen Gelände', '20.12.2026', 'Ski alpin', 8, 'quer'],
	['Ayla Kern', 'Tiefschnee, mittlere Radien', '19.12.2026', 'Ski alpin', 17, 'hoch'],
	['Ruben Thal', 'Lange Kurven, geschnitten', '19.12.2026', 'Snowboard', 17, 'hoch'],
	['Pia Lorenzen', 'Paralleles Kurvenfahren', '18.12.2026', 'Ski alpin', 17, 'quer'],
	['Yusuf Hain', 'Kurzschwung im Steilhang', '18.12.2026', 'Ski alpin', 14, 'hoch'],
	['Greta Vollmer', 'Pflugkurven', '17.12.2026', 'Ski alpin', 17, 'quer'],
	['Nils Oster', 'Mittlere Radien, Tempo halten', '17.12.2026', 'Ski alpin', 17, 'hoch']
];

let naechsteId = 1;
function neuerStand(anzahl) {
	return MERKMALE.map((_, i) => ({ wert: i < anzahl ? BEISPIEL[i] : null, hinweis: '', bilder: [], aus: false }));
}
function neuerReport(teile = {}) {
	return {
		id: `r${naechsteId++}`,
		wer: '',
		aufgabe: 'Kurzschwung im Steilhang',
		coach: 'Mira Holt',
		datum: '23.12.2026',
		disziplin: 'Ski alpin',
		video: null,
		fehlt: null,
		kopie: null,
		stand: neuerStand(0),
		gesamt: '',
		raenge: [],
		massnahmen: [],
		stelle: 0,
		...teile
	};
}
function beispielReports(anzahl) {
	return LISTE.slice(0, anzahl).map(([wer, aufgabe, datum, disziplin, bewertet, video]) => {
		const fertig = bewertet === 17;
		const r = neuerReport({
			wer,
			aufgabe,
			datum,
			disziplin,
			video: { ...VIDEOS[video] },
			stand: neuerStand(bewertet),
			gesamt: fertig ? 'Rhythmische, flüssige Fahrt mit gutem Tempo. Im Steilen kommt der Druck spät, beim Kurvenwechsel geht das Gewicht nach hinten.' : '',
			raenge: fertig ? [4, 2] : [],
			massnahmen: fertig ? ['Beim Kurvenwechsel aktiv nach vorne aufrichten'] : []
		});
		if (fertig) r.stand[4].hinweis = 'Das Becken bleibt über den Ski, der Oberkörper kippt mit.';
		return r;
	});
}

const aktiveVon = (stand) => stand.map((s, i) => (s.aus ? -1 : i)).filter((i) => i >= 0);
const zahlen = (stand) => {
	const a = aktiveVon(stand);
	return { alle: a.length, bewertet: a.filter((i) => stand[i].wert).length };
};
const belegt = (mb) => (mb >= 1000 ? `${(mb / 1000).toFixed(1).replace('.', ',')} GB` : `${mb} MB`);
