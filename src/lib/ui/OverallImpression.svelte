<script lang="ts">
	import type { ReportData } from '#lib/format/types.ts';
	import { current } from '#lib/report/current.svelte.ts';
	import { useFrame } from '#lib/report/frame.svelte.ts';
	import TextArea from './TextArea.svelte';

	/** The second half of „Fahrt“ (spec 2, 6.6): one free text, at most 1500 characters and 20 line breaks (spec 4.2). */
	let { report }: { report: ReportData } = $props();

	const frame = useFrame();
	/** The keyboard leaves little room on the phone, and right above stands „Gesamtbild“ already, as the name of the half. */
	const ohneName = $derived(frame.tastaturOffen && !frame.pc);
	/** On a small one it leaves less than the 88 px of the field with the line around it. */
	const knapp = $derived(ohneName && frame.lage.koerper.h < 90);
</script>

<TextArea
	field="gesamtbild"
	label="Gesamtbild"
	value={report.gesamtbild}
	fuellt
	{ohneName}
	{knapp}
	placeholder="Kurze Einschätzung der ganzen Fahrt"
	onvalue={(value) => current.session?.edit('gesamtbild', value)}
	onblur={() => void current.session?.flush().catch(reportError)}
/>
