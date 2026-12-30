<script lang="ts">
	import katalog from 'virtual:katalog';
	import { config } from '#lib/config.ts';
	import { activeFeedback } from '#lib/feedback.ts';
	import Contact from '#lib/ui/Contact.svelte';
	import LegalPage from '#lib/ui/LegalPage.svelte';

	// Spec 11.1: fixed blocks describe what the app does, the operator's parts come from the configuration,
	// the feedback section shows only with a feedback service set up. Template: the workshop app's text.
	const { name, anschrift, hoster, aufsicht } = config.betreiber;
	const feedback = activeFeedback() !== null;
</script>

<LegalPage title="Datenschutz">
	<h2>Kurz gesagt</h2>
	<p>
		{config.name} kommt ohne Anmeldung, ohne Cookies und ohne Statistik aus. Reports, Videos und Standbilder bleiben auf deinem
		Gerät. Nach außen geht nur, was du selbst auslöst.
	</p>

	<h2>Wer verarbeitet</h2>
	<p>Verantwortlich ist {name}, {anschrift}, erreichbar über <Contact />.</p>

	<h2>Was auf deinem Gerät bleibt</h2>
	<ul>
		<li>Reports mit allen Eingaben, Videos und Standbildern speichert die App im Speicher deines Browsers auf diesem Gerät.</li>
		<li>Das PDF entsteht auf deinem Gerät. Ob und an wen du es weitergibst, entscheidest du.</li>
		<li>Deine Wahl für helles oder dunkles Schema, ob das Handy beim Tippen vibriert und ob nach der Ampel von selbst das nächste Merkmal folgt.</li>
		{#if feedback}<li>Ein Feedback, das du angefangen und noch nicht gesendet hast, mit deinem Namen, falls du ihn einträgst.</li>{/if}
	</ul>
	<p>
		Löschen kannst du einen einzelnen Report in der App mit „Report löschen“, alles zusammen, indem du die Websitedaten im Browser
		löschst oder die App vom Gerät entfernst.
	</p>

	<h2>Gefilmte Personen</h2>
	<p>Wer andere filmt und das PDF oder die Report-Datei weitergibt, verantwortet das selbst.</p>

	<h2>Report-Datei</h2>
	<p>
		Eine Report-Datei enthält den Report mit seinen Eingaben und Standbildern, aber kein Video. Sie entsteht auf deinem Gerät und
		geht nur dorthin, wohin du sie weitergibst.
	</p>

	<h2>Beim Aufruf der App</h2>
	<p>
		Die Dateien der App liefert {hoster} aus. Ein Zugriffsprotokoll führt der Betreiber nicht. Mit dem Hoster besteht ein Vertrag zur
		Auftragsverarbeitung. Schriften liegen in der App, Inhalte von Dritten lädt sie nicht nach. Links nach außen öffnen fremde Seiten
		erst, wenn du sie antippst.
	</p>

	{#if feedback}
		<h2>Feedback</h2>
		<p>
			Über „Feedback geben“ kannst du eine Rückmeldung zur App schicken. Gesendet werden dein Text, dein Name (falls du ihn einträgst),
			die Seite und die Version der App. Nichts aus deinen Reports, kein Video.
		</p>
		<p>
			Die Rückmeldungen liegen in einer Datenbank des Betreibers und werden zwölf Monate nach Eingang gelöscht. Lesen kann sie nur der
			Betreiber. Inhalte gibt er bei Bedarf ohne Namen an den Autor des Katalogs weiter ({katalog.urheber}).
		</p>
	{/if}

	<h2>Rechtsgrundlagen</h2>
	<p>
		Reports, Videos, Standbilder, PDF und Report-Datei verarbeitet der Betreiber nicht, sie bleiben auf deinem Gerät. Damit die App
		dich erreicht, verarbeitet der Server beim Aufruf technisch deine IP-Adresse, ohne sie zu speichern. Rechtsgrundlage ist das
		berechtigte Interesse des Betreibers, die App bereitzustellen (Art. 6 Abs. 1 lit. f DSGVO).
	</p>
	{#if feedback}
		<p>
			Eine Rückmeldung schickst du freiwillig. Rechtsgrundlage ist deine Einwilligung (Art. 6 Abs. 1 lit. a DSGVO). Du kannst sie
			jederzeit über <Contact /> widerrufen, dann löscht der Betreiber deine Rückmeldung.
		</p>
	{/if}

	<h2>Deine Rechte</h2>
	<p>
		Du kannst Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung, Datenübertragbarkeit und Widerspruch verlangen, formlos
		über <Contact />. Beschweren kannst du dich bei der Aufsichtsbehörde: {aufsicht}.
	</p>
</LegalPage>
