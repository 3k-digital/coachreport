<script lang="ts">
	import { feelChoice } from '#lib/app/haptics.svelte.ts';
	import { closeSheet, sheets } from '#lib/app/nav.svelte.ts';
	import type { Ampel, CatalogMerkmal } from '#lib/format/types.ts';
	import Button from './Button.svelte';
	import Icon from './Icon.svelte';
	import Message from './Message.svelte';
	import Sheet from './Sheet.svelte';
	import { STUFEN } from './AmpelRail.svelte';

	/**
	 * The sheet „Merkmale wählen“ (spec 2, 8.2), the same for a new report and for the open one; `stackSheet` opens
	 * it above the sheet it belongs to. Every change counts at once, but a report has at least one feature: with
	 * none chosen here the choice before stays, also when the sheet closes. A report of version 1.0 may come with none.
	 */
	type Props = {
		/** The features of the discipline, in the order of the catalog. */
		merkmale: CatalogMerkmal[];
		disziplin: string;
		/** IDs of the chosen ones among `merkmale`. */
		auswahl: string[];
		/** The levels of an open report, by feature. */
		stufen?: Record<string, Ampel | null>;
		/** What the last change did besides, below the list, so no row moves under the finger. */
		hinweis?: string | null;
		/** Only called with at least one feature. */
		onchange: (auswahl: string[]) => void;
	};

	let { merkmale, disziplin, auswahl, stufen = {}, hinweis = null, onchange }: Props = $props();

	/** Nothing is ticked here, while `auswahl` still has the last choice. */
	let none = $state(false);
	/** „Fertig“ was tapped with nothing ticked. */
	let asked = $state(false);
	const chosen = $derived(none ? [] : auswahl);

	const open = $derived(sheets.top === 'auswahl');
	$effect(() => {
		// It opens with the choice that counts.
		if (open) none = asked = false;
	});

	function choose(next: string[]): void {
		feelChoice();
		none = next.length === 0;
		asked = false;
		if (!none) onchange(next);
	}

	function toggle(id: string): void {
		choose(merkmale.map((m) => m.id).filter((x) => (x === id) !== chosen.includes(x)));
	}

	function done(): void {
		if (!chosen.length) asked = true;
		else closeSheet();
	}

	const stufe = (id: string) => STUFEN.find((s) => s.wert === stufen[id])?.name;
</script>

<Sheet name="auswahl" title="Merkmale wählen">
	<div class="auswahl">
		<p role="status" class={['zahl', { fehlt: asked }]}>
			{asked ? 'Wähle mindestens ein Merkmal.' : `${chosen.length} von ${merkmale.length} gewählt`}
		</p>
		<ul>
			{#each merkmale as m (m.id)}
				<li>
					<label>
						<span class="kasten">
							<input type="checkbox" checked={chosen.includes(m.id)} onchange={() => toggle(m.id)} />
							<Icon name="haken" size={16} />
						</span>
						<span class="name">{m.fassungen[disziplin].kurz}</span>
						{#if stufe(m.id)}<span class="stufe">{stufe(m.id)}</span>{/if}
					</label>
				</li>
			{/each}
		</ul>
	</div>
	{#snippet footer()}
		<div class="ende">
			{#if hinweis}<Message art="info"><p>{hinweis}</p></Message>{/if}
			<div class="fertig">
				<Button variant="leise" onclick={() => choose(merkmale.map((m) => m.id))}>Alle</Button>
				<Button variant="leise" onclick={() => choose([])}>Keines</Button>
				<Button variant="tinte" onclick={done}>Fertig</Button>
			</div>
		</div>
	{/snippet}
</Sheet>

<style>
	/* List and foot reach the edges of the sheet, over the padding of its parts. */
	.auswahl,
	.fertig {
		--innen: 16px;
		margin: -4px calc(-1 * var(--innen)) 0;
	}
	.auswahl {
		margin-bottom: -16px;
	}
	/* The count stays in sight while the list scrolls. */
	.zahl {
		position: sticky;
		top: -4px;
		z-index: 1;
		display: flex;
		align-items: center;
		min-height: 44px;
		margin: 0;
		padding: 0 var(--innen);
		border-bottom: 1px solid var(--color-border-soft);
		background: var(--color-ground);
		font-size: 0.875rem;
		font-weight: 600;
		color: var(--color-text-muted);
	}
	.fehlt {
		font-weight: 700;
		color: var(--color-state-error);
	}
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li + li {
		border-top: 1px solid var(--color-border-soft);
	}
	label {
		display: flex;
		align-items: center;
		gap: 12px;
		min-height: 48px;
		padding: 6px var(--innen);
		font-size: 1rem;
		line-height: 1.3125rem;
		cursor: pointer;
	}
	.kasten {
		position: relative;
		flex: none;
		display: grid;
		place-items: center;
		width: 20px;
		height: 20px;
	}
	input {
		appearance: none;
		position: absolute;
		inset: 0;
		margin: 0;
		border: 1px solid var(--color-border);
		border-radius: var(--radius-micro);
		cursor: inherit;
	}
	input:checked {
		border-color: var(--color-text-strong);
		background: var(--color-text-strong);
	}
	.kasten > :global(.icon) {
		position: relative;
		visibility: hidden;
		stroke-width: 3;
		color: var(--color-ground);
		pointer-events: none;
	}
	input:checked + :global(.icon) {
		visibility: visible;
	}
	.name {
		flex: 1;
		min-width: 0;
		color: var(--color-text-muted);
	}
	label:has(:checked) > .name {
		color: var(--color-text);
	}
	.stufe {
		font-size: 0.875rem;
		font-weight: 700;
		color: var(--color-text-strong);
	}
	.ende {
		display: flex;
		flex-direction: column;
		gap: 12px;
		min-width: 0;
	}
	.fertig {
		display: grid;
		grid-template-columns: 1fr 1fr 1.5fr;
		gap: 8px;
		padding: 8px var(--innen) 0;
		border-top: 1px solid var(--color-border-soft);
	}
	@container (max-width: 17rem) {
		.fertig {
			grid-template-columns: 1fr 1fr;
		}
		.fertig > :global(:last-child) {
			grid-column: 1 / -1;
		}
	}
	/* As the pair of quiet buttons in „Neuer Report“. */
	.fertig > :global(.knopf) {
		min-height: max(36px, var(--ziel));
		padding: 0 8px;
		font-size: 1rem;
		font-weight: 700;
		letter-spacing: normal;
	}

	@media (min-width: 900px) and (min-height: 500px) {
		.auswahl,
		.fertig {
			--innen: 24px;
		}
	}
	/* As `--ziel` in app.css: smaller only for the mouse. */
	@media (min-width: 900px) and (min-height: 500px) and (pointer: fine) {
		label {
			min-height: 34px;
			padding-block: 5px;
		}
	}
	@media (hover: hover) {
		label:hover {
			background: var(--color-surface);
		}
	}
</style>
