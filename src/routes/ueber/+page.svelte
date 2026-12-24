<script lang="ts">
	import katalog from 'virtual:katalog';
	import { config } from '#lib/config.ts';
	import { COPYRIGHT, LIZENZ_CODE, RECHTEINHABER, REPO } from '#lib/legal.ts';
	import Contact from '#lib/ui/Contact.svelte';
	import LegalPage from '#lib/ui/LegalPage.svelte';

	// Spec 11.1 › „Über“. „Beruht auf Coachreport“ with link and copyright line is fixed in the code (spec 12.1).
	const version = config.testinstanz ? `${config.appVersion}+${config.commit}` : config.appVersion;
</script>

<LegalPage title="Über">
	<p>
		{config.name} ist eine quelloffene Web-App für Schneesportlehrer*innen. Ein Coach lädt das Video einer Fahrt, bewertet Merkmale mit
		der Ampel, übernimmt Standbilder, hält Fehler und Korrekturmaßnahmen fest und gibt das Ergebnis als PDF weiter. Videos verlassen das
		Gerät nie.
	</p>
	<p class="meta">Version {version} · Katalog {katalog.name}, Version {katalog.version}</p>

	<h2>Rechteinhaber und Lizenzen</h2>
	<p>Rechteinhaber sind {RECHTEINHABER}.</p>
	<ul>
		<li>Code: <a href={LIZENZ_CODE.link} rel="noreferrer">{LIZENZ_CODE.name}</a></li>
		<li>Katalog: <a href={katalog.lizenz.link} rel="noreferrer">{katalog.lizenz.name}</a></li>
		<li>Für Code und Katalog: die <a href="/zusatzerlaubnis">Zusatzerlaubnis</a> für den Unterricht</li>
	</ul>

	<h2>Katalog</h2>
	<p>
		„{katalog.name}“ von {katalog.urheber}, {katalog.einrichtung}.<br />
		© {katalog.jahr} {RECHTEINHABER}. Lizenz: <a href={katalog.lizenz.link} rel="noreferrer">{katalog.lizenz.name}</a>.<br />
		Der Katalog wird ohne Gewährleistung bereitgestellt, wie in der Lizenz beschrieben.<br />
		Quelle: <a href={katalog.quelle} rel="noreferrer">{katalog.quelle}</a>
	</p>

	<h2>Quelltext und Kontakt</h2>
	<p>Quelltext: <a href={REPO} rel="noreferrer">{REPO}</a></p>
	<p>Kontakt: <Contact /></p>
	<p>Bibliotheken und Schriften stehen unter eigenen Lizenzen: <a href="/drittlizenzen">Drittlizenzen</a></p>

	<p class="klein muted"><a href={REPO} rel="noreferrer">Beruht auf Coachreport</a> · {COPYRIGHT}</p>
</LegalPage>
