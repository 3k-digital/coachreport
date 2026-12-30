<script lang="ts">
	import { flushSync } from 'svelte';
	import { LIMITS } from '#lib/format/limits.ts';
	import type { ReportData } from '#lib/format/types.ts';
	import { current } from '#lib/report/current.svelte.ts';
	import { useFrame } from '#lib/report/frame.svelte.ts';
	import Button from './Button.svelte';
	import { releaseAfterPointer } from './focus.ts';
	import { broughtBack, removed, takenOut, type Entfernt } from './removed.ts';
	import Icon from './Icon.svelte';
	import TextArea from './TextArea.svelte';
	import UndoRow from './UndoRow.svelte';

	/**
	 * The second half of „Fazit“ (spec 2, 6.6): up to six measures, each with a remove button. Every one that said
	 * something can be brought back at its place until something else changes; another removal is no such change.
	 */
	let { report }: { report: ReportData } = $props();

	const frame = useFrame();
	const measures = $derived(report.korrekturmassnahmen);

	let schluessel = 0;
	let root: HTMLElement | undefined = $state();
	const field = (i: number) => root!.querySelectorAll('textarea')[i];

	/** What an action in this station changes. */
	const stand = $derived(JSON.stringify([measures, report.rangfolge, frame.haelfte, frame.nurLesen]));
	/** The measures taken out, in the order they stand in; `i`: the measure each of them stands before. */
	let entfernt = $state.raw<Entfernt[]>([]);
	/** What the station held after the last removal or return: until then they can come back. */
	let gilt = '';
	let said = $state('');
	$effect(() => {
		if (entfernt.length && gilt !== stand) {
			entfernt = [];
			said = '';
		}
	});

	function change(to: (measures: string[]) => string[]): void {
		current.session?.set((r) => ({ ...r, korrekturmassnahmen: to(r.korrekturmassnahmen) }));
	}

	function add(): void {
		flushSync(() => change((m) => [...m, '']));
		field(measures.length - 1).focus();
	}

	// After a press by key the focus stays near, because the button itself may be gone.

	function remove(i: number, event: MouseEvent): void {
		const text = measures[i];
		const key = ++schluessel;
		flushSync(() => {
			change((m) => m.filter((_, j) => j !== i));
			entfernt = takenOut(entfernt, i, text.trim() ? { key, text } : null);
			gilt = stand;
			if (text.trim()) said = removed(text);
		});
		if (event.detail) return releaseAfterPointer(event);
		const target = root!.querySelector(`[data-entfernt="${key}"] button`) ?? root!.querySelectorAll('.weg')[Math.min(i, measures.length - 1)] ?? root!.querySelector(':scope > button');
		(target as HTMLElement | null)?.focus();
	}

	function undo({ key, i, text }: Entfernt, event: MouseEvent): void {
		flushSync(() => {
			change((m) => [...m.slice(0, i), text, ...m.slice(i)]);
			entfernt = broughtBack(entfernt, key);
			gilt = stand;
			said = '';
		});
		if (!event.detail) field(i).focus();
	}
</script>

<!-- What stood before measure `i`, or after the last one. -->
{#snippet zurueck(i: number)}
	{#each entfernt.filter((e) => e.i === i) as e (e.key)}
		<li class="entfernt" data-entfernt={e.key}><UndoRow text={removed(e.text)} onundo={(event) => undo(e, event)} /></li>
	{/each}
{/snippet}

<div class="massnahmen" bind:this={root}>
	{#if measures.length || entfernt.length}
		<ol>
			{#each measures as text, i (i)}
				{@render zurueck(i)}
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
							<Icon name="weg" size={18} />
						</button>
					{/if}
				</li>
			{/each}
			{@render zurueck(measures.length)}
		</ol>
	{/if}
	{#if measures.length < LIMITS.korrekturmassnahmen && !frame.nurLesen}
		<Button variant="leise" full onclick={add}><Icon name="plus" size={18} />Korrekturmaßnahme hinzufügen</Button>
	{/if}
	<span class="sr" role="status">{said}</span>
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
	/* As high as the field that was here. */
	.entfernt {
		align-items: center;
		min-height: max(36px, var(--ziel));
	}
	@media (hover: hover) {
		.weg:hover {
			color: var(--color-text-strong);
		}
	}
</style>
