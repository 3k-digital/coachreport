<script lang="ts">
	import { LIZENZ_CODE, LIZENZ_KONTAKT, RECHTEINHABER, REPO } from '#lib/legal.ts';
	import LegalPage from '#lib/ui/LegalPage.svelte';

	// Spec 11.1, 16.2: the additional permission in its German wording (draft in
	// .scratch/erste-fassung/prototype/lizenz/ZUSATZERLAUBNIS.md). The licence contact is fixed in legal.ts (ticket 90).
</script>

<LegalPage title="Zusatzerlaubnis" fallback="/ueber">
	<p>
		Coachreport steht unter zwei Lizenzen: der Code unter der <a href={LIZENZ_CODE.link} rel="noreferrer">PolyForm Noncommercial License
			1.0.0</a>, der Katalog unter
		<a href="https://creativecommons.org/licenses/by-nc-sa/4.0/deed.de" rel="noreferrer">Creative Commons Namensnennung – Nicht kommerziell –
			Weitergabe unter gleichen Bedingungen 4.0 International (CC BY-NC-SA 4.0)</a>. Zusätzlich zu diesen Lizenzen erteilen die
		Rechteinhaber {RECHTEINHABER} die folgende Erlaubnis. Sie erweitert die Lizenzen, ändert sie aber nicht. Wo diese Erlaubnis nicht
		greift, gelten allein die Lizenzen.
	</p>

	<h2>1. Was erlaubt ist</h2>
	<p>
		Erlaubt ist, Coachreport und den Katalog im Unterricht und in der Ausbildung im Schneesport einzusetzen. Das gilt auch, wenn für den
		Unterricht ein Entgelt gezahlt wird, und auch in gewerblichen Skischulen, Vereinen und Verbänden.
	</p>
	<p>
		Die Erlaubnis umfasst auch eine eigene Instanz und eigene Anpassungen von Code und Katalog, solange sie nur im Unterricht der eigenen
		Einrichtung genutzt werden.
	</p>

	<h2>2. Was nicht erlaubt ist</h2>
	<p>Nicht erlaubt ist,</p>
	<ul>
		<li>
			Reports, Videoanalysen oder PDF aus Coachreport als eigene Leistung mit eigenem Preis anzubieten, etwa als Zusatzleistung, als Paket
			oder als Einzelposten auf einer Preisliste oder Rechnung,
		</li>
		<li>Coachreport, eine eigene Instanz oder angepasste Fassungen Dritten gegen Entgelt bereitzustellen.</li>
	</ul>
	<p>Ein Report, der ohne eigenen Preis Teil des Unterrichts ist, bleibt erlaubt.</p>

	<h2>3. Lizenz auf Anfrage</h2>
	<p>
		Wer Reports als eigene Leistung mit eigenem Preis anbieten oder Coachreport Dritten gegen Entgelt bereitstellen möchte, kann eine
		Lizenz anfragen: <a href={LIZENZ_KONTAKT}>{LIZENZ_KONTAKT}</a>.
	</p>

	<h2>4. Geltungsbereich</h2>
	<p>
		Die Erlaubnis gilt für den Code und den Katalog der Rechteinhaber, auch in Kopien und Bearbeitungen anderer. Für Änderungen Dritter
		gilt sie nur, wenn deren Urheber sie ebenso erteilen.
	</p>
	<p>
		Sie gilt nicht für Schriften und fremden Code, die mit Coachreport ausgeliefert werden. Diese stehen unter ihren eigenen Lizenzen
		(siehe <a href="{REPO}/blob/master/LICENSE.md" rel="noreferrer">LICENSE.md</a> und <a href="/drittlizenzen">Drittlizenzen</a>). Namen,
		Logos und Symbole sind nicht mitlizenziert (siehe dort unter „Namen und Zeichen“).
	</p>

	<h2>5. Dauer und Änderungen</h2>
	<p>
		Die Erlaubnis gilt unwiderruflich für jede Version, mit der sie veröffentlicht wurde. Ändern die Rechteinhaber sie, gilt die neue
		Fassung nur für spätere Versionen.
	</p>

	<h2>6. Gewährleistung und Haftung</h2>
	<p>Gewährleistung und Haftung richten sich nach den Lizenzen.</p>

	<h2>7. Sprache</h2>
	<p>Diese Erlaubnis liegt auf Deutsch und auf Englisch vor. Bei Abweichungen gilt der deutsche Text.</p>
</LegalPage>
