<script lang="ts">
	import { onMount, type Component } from 'svelte';
	import { onNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import '../app.css';
	import { dropSecondTap, isSecondTap, notePointer } from '#lib/app/double-tap.ts';
	import { isInstalled, isLegalRoute, mustInstall, showsInstallPage } from '#lib/app/install.ts';
	import { followInstallOffer } from '#lib/app/install.svelte.ts';
	import { watchKeyboard } from '#lib/app/keyboard.ts';
	import { layout, watchLayout } from '#lib/app/layout.svelte.ts';
	import { dropRestoredSheets, goOnce, onTop } from '#lib/app/nav.svelte.ts';
	import { watchScheme } from '#lib/app/scheme.svelte.ts';
	import { app, startApp, startup } from '#lib/app/startup.svelte.ts';
	import { versions, watchServiceWorker } from '#lib/app/versions.svelte.ts';
	import { config } from '#lib/config.ts';
	import { headFor } from '#lib/instance-head.ts';
	import { current } from '#lib/report/current.svelte.ts';
	import { reportIdFromHash, stationHref, STATIONS } from '#lib/report/route.ts';
	import BlockedNotice from '#lib/ui/BlockedNotice.svelte';
	import DropVeil from '#lib/ui/DropVeil.svelte';
	import Header from '#lib/ui/Header.svelte';
	import InstallPage from '#lib/ui/InstallPage.svelte';
	import PortraitNotice from '#lib/ui/PortraitNotice.svelte';
	import RefusalPage from '#lib/ui/RefusalPage.svelte';
	import StartNotice from '#lib/ui/StartNotice.svelte';
	import StorageSheet from '#lib/ui/StorageSheet.svelte';
	import TestBand from '#lib/ui/TestBand.svelte';
	import UpgradeFailedPage from '#lib/ui/UpgradeFailedPage.svelte';
	import YieldPage from '#lib/ui/YieldPage.svelte';
	import type { StartupResult } from '#lib/storage/startup.ts';
	import { exposeTestApi } from '#lib/testing/hooks.ts';
	import { deviceKind } from '#lib/share.ts';

	let { children } = $props();

	const inReport = $derived(page.route.id?.startsWith('/report/(stationen)') ?? false);

	// Test build only: `/?bausteine` shows the base components instead of the page (frame.spec.ts).
	let Bausteine: Component | null = $state(null);

	/**
	 * iPhone or iPad in the tab: only the install page and the legal pages, no start and no database (spec
	 * 9.1). The development version lets the tab through; an instance never does.
	 */
	let mustInstallOn = $state<'iphone' | 'ipad' | null>(null);

	/** The open station; a page that shows in its place, like the install page, is none. While the app starts it counts. */
	const station = $derived(
		!mustInstallOn && (app.page === null || app.page === 'bereit') ? STATIONS.find((s) => page.route.id === `/report/(stationen)/${s.key}`) : undefined
	);
	const head = $derived(headFor(config, station?.name));
	/** A phone held sideways is for rating only (spec 2, 6.4). */
	const rates = $derived(station?.key === 'bewerten');
	const covered = $derived(layout.sideways && !rates);
	/** What lies on top: a tap that has changed it takes its second half along (double-tap.ts). */
	const oben = $derived(covered ? 'hinweis-quer' : onTop());
	/** From another station of a report the notice leads there. */
	const report = $derived(inReport && !mustInstallOn && app.page === 'bereit' ? reportIdFromHash(page.url.hash) : null);

	/** How deep a page lies: the start page, a report with its stations, the pages of the legal information. */
	const tiefe = (route: string | null) => (route === '/' ? 0 : route?.startsWith('/report') ? 1 : 2);
	/** So long a page may take until its parts are there. */
	const ANKUNFT_MS = 1000;
	let angekommen: ReturnType<typeof setTimeout> | undefined;
	// Another page glides in from its side (app.css). The stations stand side by side in one frame and change in place. No
	// view transition: SvelteKit waits for one, and who goes back meanwhile gets the page he has just left.
	onNavigate(({ from, to, type }) => {
		const [a, b] = [from?.route.id ?? null, to?.route.id ?? null];
		if (a === b) return;
		const { dataset } = document.documentElement;
		clearTimeout(angekommen);
		delete dataset.weg;
		if (!a || !b || (tiefe(a) === 1 && tiefe(b) === 1)) return;
		dataset.weg = (tiefe(b) - tiefe(a) || (type === 'popstate' ? -1 : 1)) > 0 ? 'tiefer' : 'zurueck';
		angekommen = setTimeout(() => delete dataset.weg, ANKUNFT_MS);
	});

	onMount(() => {
		dropRestoredSheets();
		// Offline and new versions (spec 9.4, 9.5), also for the install page: the web app starts from it.
		watchServiceWorker();
		// Follows the device and the choice of other windows, on the install page too (spec 2, 4.2).
		const stopScheme = watchScheme();
		const kind = deviceKind(navigator.userAgent, navigator.maxTouchPoints, navigator.platform);
		if (!import.meta.env.DEV && (kind === 'iphone' || kind === 'ipad') && mustInstall(kind, isInstalled())) {
			mustInstallOn = kind;
			const stopLayout = watchLayout();
			return () => {
				stopScheme();
				stopLayout();
			};
		}
		// Follows the browser's offer at once, so the start page does not miss an early one (spec 9.3).
		const stopOffer = followInstallOffer();
		// The pages wait for the open database, not for the cleanup (spec 4.9, ruling R12).
		const started = startApp(() => current.session);
		started.catch(() => {});
		if (import.meta.env.MODE === 'test') {
			// The test API resolves with the probe result once the startup cleanup has ended.
			const finished = started.then(async (): Promise<StartupResult> => {
				await startup.cleanup;
				return startup.result!;
			});
			void exposeTestApi(finished);
			if (new URLSearchParams(location.search).has('bausteine')) {
				void import('#lib/testing/Bausteine.svelte').then((module) => (Bausteine = module.default));
			}
		}
		const stopLayout = watchLayout();
		const stopKeyboard = watchKeyboard();
		return () => {
			stopScheme();
			stopOffer();
			stopLayout();
			stopKeyboard();
		};
	});
</script>

<!-- One title, theme colour and noindex for every page, the install page included (spec 12.2, 13.3). -->
<svelte:head>
	<title>{head.title}</title>
	<!-- One meta for both schemes: the script in app.html and lib/app/scheme.svelte.ts set `content` (spec 2, 4.3). -->
	<meta name="theme-color" content={head.themeColor.hell} data-hell={head.themeColor.hell} data-dunkel={head.themeColor.dunkel} />
	{#if head.noindex}<meta name="robots" content="noindex" />{/if}
</svelte:head>

<!-- Here, because a sheet is often gone when the second tap of a double tap comes (spec 2, 8.3). The notice is like one. -->
<!-- Safari on the iPhone shows a press (`:active`) only on a page that listens to touches. -->
<svelte:window
	ontouchstart={() => {}}
	onpointerdowncapture={notePointer}
	onmousedowncapture={(event) => {
		// The press of the second tap would take the focus, in a text field with the keyboard. A finger sends it with its click.
		if (isSecondTap(event, oben)) event.preventDefault();
	}}
	onclickcapture={(event) => dropSecondTap(event, oben)}
/>

<!-- Frame of every page, top down: notice for a phone held sideways (over everything but „Bewerten“), band of
     the test instance, then the page in its column; its header holds the band for a state of the report. -->
<PortraitNotice show={covered} zurueck={report ? () => goOnce(stationHref('bewerten', report)) : undefined} />
<div class="app" data-layout={layout.current} inert={covered || versions.yielded !== null}>
	{#if config.testinstanz}<TestBand />{/if}
	<div class={['spalte', { quer: layout.sideways }]}>
		{#if Bausteine}
			<Bausteine />
		{:else if mustInstallOn}
			{#if showsInstallPage(page.route.id)}<InstallPage kind={mustInstallOn} />{:else}{@render children()}{/if}
		{:else if app.page === 'bereit' || isLegalRoute(page.route.id)}
			<!-- The legal pages use no storage: readable also while the app starts or cannot start (spec 11.1). -->
			{@render children()}
		{:else if app.page === 'weigerung'}
			<RefusalPage />
		{:else if app.page === 'anheben-gescheitert'}
			<UpgradeFailedPage error={app.upgradeError} />
		{:else if app.page}
			<StartNotice missing={app.missing} />
		{:else}
			<!-- While the start runs: the header only, and the notice of an upgrade that waits (spec 10.4). -->
			<Header />
			{#if versions.blocked}<BlockedNotice />{/if}
		{/if}
	</div>
</div>
{#if app.page === 'bereit'}<StorageSheet />{/if}
<!-- Dropping a file anywhere in the window (spec 6.7); on every page, so the browser never opens the file. -->
<DropVeil />
<!-- Another version took over (spec 10.4): over everything, the page behind takes no input. -->
{#if versions.yielded}<YieldPage unsaved={versions.yielded.unsaved} />{/if}

<style>
	.app {
		display: flex;
		flex-direction: column;
		/* The keyboard lies over the app, which gives way: `env` where the browser has an API for it, elsewhere
		   the variables of keyboard.ts (ticket 91; spec 2, 6.3). */
		/* Not `dvh`: in the installed app on Android it stays too large after a reload, and the foot of the
		   frame ends up below the screen. Percent of `html` and `body` (app.css) follows the window. */
		height: calc(100% - env(keyboard-inset-height, 0px) - var(--tastatur-unten, 0px));
		padding-top: var(--tastatur-oben, 0px);
	}
	/* Phone layout: one column of at most 640 px, centred on the tinted ground; wide layout and a phone held sideways: full width. */
	.spalte {
		flex: 1;
		min-height: 0;
		display: flex;
		flex-direction: column;
		width: min(100%, 640px);
		margin-inline: auto;
		background: var(--color-ground);
		/* A page that glides in begins beside it. */
		overflow-x: clip;
	}
	.quer {
		width: 100%;
	}
	@media (min-width: 900px) and (min-height: 500px) {
		.spalte {
			width: 100%;
		}
	}
</style>
