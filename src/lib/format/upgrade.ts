/** The format number this app writes and checks against (spec 8.6, 10.2). */
export const CURRENT_FORMAT = 1;

/** One small step from format `from` to `from + 1`. Unknown fields pass through untouched (spec 10.5). */
export type UpgradeStep = {
	from: number;
	introduces: string[];
	apply(input: Record<string, unknown>): Record<string, unknown>;
};

/** Steps in ascending order of `from`. Empty while format 1 is the only one. */
export const UPGRADE_STEPS: UpgradeStep[] = [];

export type UpgradeResult = { ok: true; value: unknown } | { ok: false; reason: 'kaputt' | 'neuer' };

/** True if the dotted path (`report.neu`) already exists as own fields, level by level. */
function carries(input: Record<string, unknown>, path: string): boolean {
	let at: unknown = input;
	for (const key of path.split('.')) {
		if (typeof at !== 'object' || at === null || Array.isArray(at) || !Object.hasOwn(at, key)) return false;
		at = (at as Record<string, unknown>)[key];
	}
	return true;
}

/**
 * Lifts a loaded file of any older format to `target` (default: the current one). The input is unchecked. Never throws.
 * Before each step, an input that already carries a field the step introduces is broken (spec 10.5).
 */
export function upgradeFile(input: unknown, steps: UpgradeStep[] = UPGRADE_STEPS, target: number = CURRENT_FORMAT): UpgradeResult {
	if (typeof input !== 'object' || input === null || Array.isArray(input)) return { ok: false, reason: 'kaputt' };
	let current = input as Record<string, unknown>;
	const format = current.format;
	if (typeof format !== 'number' || !Number.isInteger(format) || format <= 0) return { ok: false, reason: 'kaputt' };
	if (format > target) return { ok: false, reason: 'neuer' };
	for (let n = format; n < target; n++) {
		const step = steps.find((s) => s.from === n);
		if (!step) return { ok: false, reason: 'kaputt' };
		if (step.introduces.some((path) => carries(current, path))) return { ok: false, reason: 'kaputt' };
		current = { ...step.apply(current), format: n + 1 };
	}
	return { ok: true, value: current };
}
