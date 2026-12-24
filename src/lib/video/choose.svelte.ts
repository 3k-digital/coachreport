// Choosing a video (spec 5.1), the same way for a new report and for an open one: the browser has to show a
// picture of it, and a very large one asks first. What happens with a video that passed is up to `ready`.
import { isLarge, type Checked, type VideoNote } from '#lib/report/current.svelte.ts';
import { probeVideo } from './accept.ts';

export class VideoChoice {
	/** A file is being checked. */
	checking = $state(false);
	/** Why the last file was not taken, or the question about its size. */
	note = $state<VideoNote | null>(null);
	/** Waits for „Trotzdem nehmen“. */
	large = $state.raw<Checked | null>(null);
	/** Ends the check that runs; every new check and every `clear` does. One that has been ended says nothing. */
	#stop = new AbortController();
	#ready: (c: Checked) => void;

	constructor(ready: (c: Checked) => void) {
		this.#ready = ready;
	}

	/** Resolves once the file is with `ready` or its message stands. */
	async check(file: File): Promise<void> {
		this.clear();
		const { signal } = this.#stop;
		this.checking = true;
		let probe;
		try {
			probe = await probeVideo(file, signal);
		} finally {
			if (!signal.aborted) this.checking = false;
		}
		if (signal.aborted) return;
		if (!probe.ok) {
			this.note = { art: 'spielt-nicht', camcorder: probe.grund === 'camcorder' };
			return;
		}
		const checked = { file, dauer: probe.dauer };
		if (!isLarge(file.size)) return this.#ready(checked);
		this.large = checked;
		this.note = { art: 'gross', groesse: file.size };
	}

	/** „Trotzdem nehmen“. */
	acceptLarge(): void {
		const checked = this.large;
		this.clear();
		if (checked) this.#ready(checked);
	}

	/** Takes the message down and drops a check that still runs. */
	clear(): void {
		this.#stop.abort();
		this.#stop = new AbortController();
		this.checking = false;
		this.note = null;
		this.large = null;
	}
}
