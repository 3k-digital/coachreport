<script lang="ts">
	import { page } from '$app/state';
	import { untrack } from 'svelte';
	import { go } from '#lib/app/nav.svelte.ts';
	import { app } from '#lib/app/startup.svelte.ts';
	import { openHalf } from '#lib/report/frame.svelte.ts';
	import { forward, reportIdFromHash, stationHref, type OldStep } from '#lib/report/route.ts';
	import { getReport } from '#lib/storage/reports.ts';
	import Header from './Header.svelte';

	/**
	 * An address of version 1.0 (spec 2, 6.1): the station that took its place replaces it in the history. In the app
	 * and not on the server, because it has to work without a network.
	 */
	let { old }: { old: OldStep } = $props();

	const id = $derived(reportIdFromHash(page.url.hash));

	$effect(() => {
		const wanted = id;
		untrack(() => void lead(wanted));
	});

	async function lead(wanted: string | null): Promise<void> {
		const db = app.db;
		const report = wanted && db ? await getReport(db, wanted).catch(() => undefined) : undefined;
		// Another ID came by hand meanwhile and asks for itself.
		if (id !== wanted) return;
		if (!report) return go('/', { replace: true });
		const { station, haelfte } = forward(old, report);
		openHalf(haelfte);
		return go(stationHref(station, report.kennung), { replace: true });
	}
</script>

<Header />
