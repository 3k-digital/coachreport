<script lang="ts">
	import { advance, setAdvance } from '#lib/app/advance.svelte.ts';
	import { canVibrate, feelChoice, haptics, setHaptics } from '#lib/app/haptics.svelte.ts';
	import { layout } from '#lib/app/layout.svelte.ts';
	import { followLink, openSheet } from '#lib/app/nav.svelte.ts';
	import { scheme, setScheme } from '#lib/app/scheme.svelte.ts';
	import type { SchemeChoice } from '#lib/app/scheme.ts';
	import { versions, VERSION_LABEL, type OfflineState } from '#lib/app/versions.svelte.ts';
	import { config } from '#lib/config.ts';
	import { activeFeedback } from '#lib/feedback.ts';
	import Icon from './Icon.svelte';
	import Sheet from './Sheet.svelte';

	/**
	 * The menu of the start page (spec 2, 5.2): what is needed most lies at the bottom, next to the thumb, so in a low
	 * window it opens at its end. A sheet opened from here takes its place (8.3), and a legal page takes its entry in
	 * the history, so Back leads from each of them to the start page.
	 */
	type Props = {
		/** The storage in use as `storageLine` writes it; null while the reports are being read. */
		storage: string | null;
		/** Whether the sheet „Installieren“ has something to offer or to say. */
		install: boolean;
	};

	let { storage, install }: Props = $props();

	const feedback = activeFeedback() !== null;

	/** The offline line (spec 9.4), followed by the version in every state. */
	const OFFLINE: Record<OfflineState, string> = {
		vorbereiten: 'Wird für offline vorbereitet …',
		bereit: 'Offline bereit',
		'nicht-verfuegbar': 'Offline in diesem Browser nicht verfügbar'
	};
	const SCHEMES: [SchemeChoice, string][] = [
		['geraet', 'Gerät'],
		['hell', 'Hell'],
		['dunkel', 'Dunkel']
	];
	const VIBRATION: [boolean, string][] = [
		[true, 'An'],
		[false, 'Aus']
	];
	const ADVANCE: [boolean, string][] = [
		[true, 'Von selbst'],
		[false, 'Mit Tipp']
	];
	const vibrates = canVibrate();
</script>

{#snippet choice<T>(name: string, values: [T, string][], current: T, choose: (value: T) => void)}
	<fieldset>
		<legend>{name}</legend>
		<div class="wahl">
			{#each values as [value, label] (value)}
				<label>
					<input
						type="radio"
						{name}
						checked={current === value}
						onchange={() => {
							choose(value);
							feelChoice();
						}}
					/>
					<span>{label}</span>
				</label>
			{/each}
		</div>
	</fieldset>
{/snippet}

<Sheet name="menue" title="Menü" fromEnd>
	<div class="menue">
		<div class="stand">
			<p class="meta">{config.name}{config.zusatz ? ` · ${config.zusatz}` : ''}</p>
			<p class="meta">{OFFLINE[versions.offlineState]} · Version {VERSION_LABEL}</p>
		</div>
		<nav aria-label="Rechtliches">
			<a class="zeile" href="/impressum" onclick={followLink}>Impressum<Icon name="winkel" size={18} /></a>
			<a class="zeile" href="/datenschutz" onclick={followLink}>Datenschutz<Icon name="winkel" size={18} /></a>
			<a class="zeile" href="/ueber" onclick={followLink}>Über<Icon name="winkel" size={18} /></a>
		</nav>
		{#if feedback}<button type="button" class="zeile" onclick={() => openSheet('feedback')}>Feedback geben<Icon name="bogen" size={18} /></button>{/if}
		{#if install}<button type="button" class="zeile" onclick={() => openSheet('installieren')}>Installieren<Icon name="bogen" size={18} /></button>{/if}
		<button type="button" class="zeile" onclick={() => openSheet('speicher')}>Speicher {#if storage}<span>{storage}</span>{/if}<Icon name="bogen" size={18} /></button>
		{#if vibrates}{@render choice('Vibration', VIBRATION, haptics.on, setHaptics)}{/if}
		<!-- On the PC nothing follows by itself (spec 2, 7.2). -->
		{#if layout.current === 'handy'}{@render choice('Nach der Ampel weiter', ADVANCE, advance.on, setAdvance)}{/if}
		{@render choice('Schema', SCHEMES, scheme.choice, setScheme)}
	</div>
</Sheet>

<style>
	/* The rows reach the edges of the sheet, over the padding of its content. */
	.menue {
		--innen: 16px;
		display: flex;
		flex-direction: column;
		margin: -4px calc(-1 * var(--innen)) 0;
	}
	.stand {
		padding: 0 var(--innen) 10px;
	}
	p {
		margin: 0;
		overflow-wrap: anywhere;
	}
	.zeile {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		width: 100%;
		min-height: 48px;
		padding: 0 var(--innen);
		border: 0;
		border-top: 1px solid var(--color-border-soft);
		background: transparent;
		text-align: left;
		text-decoration: none;
		font-size: 1rem;
		font-weight: 600;
		color: var(--color-text-strong);
	}
	.zeile:focus-visible {
		outline-offset: -2px;
	}
	.zeile > :global(.icon) {
		color: var(--color-text-muted);
	}
	.zeile > span {
		margin-left: auto;
		font-size: 0.875rem;
		font-weight: 400;
		color: var(--color-text-muted);
	}
	fieldset {
		min-width: 0;
		margin: 0;
		padding: 12px var(--innen) 0;
		border: 0;
		border-top: 1px solid var(--color-border-soft);
	}
	fieldset + fieldset {
		margin-top: 12px;
	}
	/* Out of the edge of the fieldset, where the browser puts it. */
	legend {
		float: left;
		width: 100%;
		margin-bottom: 8px;
		padding: 0;
		font-size: 0.875rem;
		font-weight: 600;
		line-height: 1.125rem;
		color: var(--color-text-muted);
	}
	.wahl {
		clear: both;
		display: flex;
	}
	label {
		position: relative;
		flex: 1;
	}
	/* The radio button lies over its field: the whole field takes the tap. */
	input {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		margin: 0;
		opacity: 0;
		cursor: pointer;
	}
	label > span {
		display: grid;
		place-items: center;
		min-height: max(36px, var(--ziel));
		border: 1px solid var(--color-border);
		font-size: 1rem;
		font-weight: 600;
		color: var(--color-text);
	}
	label + label > span {
		margin-left: -1px;
	}
	/* Large type: below each other. */
	@container (max-width: 17rem) {
		.wahl {
			flex-direction: column;
		}
		label + label > span {
			margin: -1px 0 0;
		}
	}
	label:active > :checked + span {
		background-image: linear-gradient(color-mix(in srgb, var(--color-ground) 20%, transparent) 0 0);
	}
	:checked + span {
		border-color: var(--color-text-strong);
		background: var(--color-text-strong);
		color: var(--color-ground);
	}
	:focus-visible + span {
		position: relative;
		outline: 2px solid var(--fokus);
		outline-offset: 2px;
	}

	@media (min-width: 900px) and (min-height: 500px) {
		.menue {
			--innen: 24px;
		}
	}
	@media (hover: hover) {
		.zeile:hover {
			background: var(--color-surface);
		}
	}
</style>
