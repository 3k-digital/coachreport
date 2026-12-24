// When the app asks for persistent storage (spec 4.7), and what the overview shows of the answer.
import { persistOnCreate, persistOnStart } from './persist.ts';

/** `denied`: the browser said no; the overview shows the quiet hint while this holds. */
export const persistence = $state({ denied: false });

const note = (answer: boolean | null) => {
	persistence.denied = answer === false;
};

/** At every start, in the background; a soft help that stays silent on errors (spec 4.10). */
export async function persistAtStart(db: IDBDatabase, hasReports: boolean): Promise<void> {
	try {
		note(await persistOnStart(db, hasReports));
	} catch {
		// Nothing to show.
	}
}

/**
 * Call where a report record is first stored: asks once, for the first report, and otherwise only takes
 * the remembered answer. Not awaited by the caller; the hint follows in the same session.
 */
export function persistAfterCreate(db: IDBDatabase): void {
	persistOnCreate(db).then(note, () => {});
}
