<script lang="ts">
	import { flushSync } from 'svelte';
	import { LIMITS } from '#lib/format/limits.ts';
	import type { ReportData } from '#lib/format/types.ts';
	import { current } from '#lib/report/current.svelte.ts';
	import { useFrame } from '#lib/report/frame.svelte.ts';
	import Button from './Button.svelte';
	import { releaseAfterPointer } from './focus.ts';
	import Icon from './Icon.svelte';
	import TextArea from './TextArea.svelte';

	/**
	 * The second half of „Fazit“ (spec 2, 6.6): up to six measures, each with a remove button. One that said something
	 * can be brought back until the next action.
	 */
	let { report }: { report: ReportData } = $props();

	const frame = useFrame();
	const measures = $derived(report.korrekturmassnahmen);

	let root: HTMLElement | undefined = $state();
	const field = (i: number) => root!.querySelectorAll('textarea')[i];

	/** What an action in this station changes. */
	const stand = $derived(JSON.stringify([measures, report.rangfolge, frame.haelfte, frame.nurLesen]));
	/** The measure taken out last with its place, and what the station held right after that. */
	let entfernt = $state<{ i: number; text: string; stand: string } | null>(null);
	$effect(() => {
		if (entfernt && entfernt.stand !== stand) entfernt = null;
	});

	function change(to: (measures: string[]) => string[]): void {
		flushSync(() => current.session?.set((r) => ({ ...r, korrekturmassnahmen: to(r.korrekturmassnahmen) })));
	}

	function add(): void {
		change((m) => [...m, '']);
		field(measures.length - 1).focus();
	}

	// After a press by key the focus stays near, because the button itself may be gone.

	function remove(i: number, event: MouseEvent): void {
		const text = measures[i];
		change((m) => m.filter((_, j) => j !== i));
		if (text.trim()) flushSync(() => (entfernt = { i, text, stand }));
		if (event.detail) releaseAfterPointer(event);
		else root!.querySelector<HTMLElement>(entfernt ? '.zurueck button' : ':scope > button')?.focus();
	}

	function undo(event: MouseEvent): void {
		if (!entfernt) return;
		const { i, text } = entfernt;
		change((m) => [...m.slice(0, i), text, ...m.slice(i)]);
		if (!event.detail) field(i).focus();
	}
</script>

<div class="massnahmen" bind:this={root}>
	{#if measures.length}
		<ol>
			{#each measures as text, i (i)}
				<li>
					<TextArea
						field="korrekturmassnahme"
						label="Korrekturmaßnahme {i + 1}"
						zeile
						value={text}
						onvalue={(value) => current.session?.edit(`korrekturmassnahme:${i}`, value)}
						onblur={() => void current.session?.flush().catch(reportError)}
					/>
					{#if !frame.nurLesen}
						<button type="button" class="weg" aria-label="Korrekturmaßnahme {i + 1} entfernen" title="Entfernen" onclick={(event) => remove(i, event)}>
							<Icon name="zu" size={18} />
						</button>
					{/if}
				</li>
			{/each}
		</ol>
	{/if}
	{#if measures.length < LIMITS.korrekturmassnahmen && !frame.nurLesen}
		<Button variant="leise" full onclick={add}><Icon name="plus" size={18} />Korrekturmaßnahme hinzufügen</Button>
	{/if}
	<div class="zurueck" role="status">
		{#if entfernt}
			<p {@attach (el) => el.scrollIntoView({ block: 'nearest' })}>
				Korrekturmaßnahme entfernt. <button type="button" onclick={undo}>Rückgängig</button>
			</p>
		{/if}
	</div>
</div>

<style>
	.massnahmen {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	ol {
		display: grid;
		gap: 8px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		display: flex;
	}
	button {
		border: 0;
		background: transparent;
		font: inherit;
	}
	.weg {
		flex: none;
		display: grid;
		place-items: center;
		width: 40px;
		padding: 0;
		color: var(--color-text-muted);
	}
	.massnahmen > :global(.knopf) {
		min-height: max(36px, var(--ziel-klein));
		font-size: 14px;
		font-weight: 700;
		letter-spacing: normal;
	}
	/* Always there, so a screen reader hears what comes into it. */
	.zurueck:empty {
		display: contents;
	}
	p {
		display: flex;
		align-items: center;
		gap: 12px;
		margin: 0;
		scroll-margin-block: 12px;
		font-size: 14px;
		line-height: 1.4;
		color: var(--color-text-muted);
	}
	p button {
		min-height: 40px;
		padding: 0;
		font-weight: 600;
		color: var(--color-pulse-text);
	}
	@media (hover: hover) {
		.weg:hover {
			color: var(--color-text-strong);
		}
	}
</style>
