import { describe, expect, test } from 'bun:test';
import { makeReportFile } from '../../../tests/fixtures/report-file.ts';
import { CURRENT_FORMAT, UPGRADE_STEPS, upgradeFile, type UpgradeStep } from './upgrade.ts';

describe('upgradeFile', () => {
	test('current format is 1 and has no steps yet', () => {
		expect(CURRENT_FORMAT).toBe(1);
		expect(UPGRADE_STEPS).toEqual([]);
	});

	test('format 1 passes through unchanged with zero steps', () => {
		const f = makeReportFile();
		expect(upgradeFile(structuredClone(f))).toEqual({ ok: true, value: f });
	});

	test('unknown fields pass through untouched', () => {
		const f = { ...makeReportFile(), unbekannt: { a: 1 } };
		expect(upgradeFile(structuredClone(f))).toEqual({ ok: true, value: f });
	});

	test('newer format is rejected as newer', () => {
		expect(upgradeFile({ ...makeReportFile(), format: 2 })).toEqual({ ok: false, reason: 'neuer' });
		expect(upgradeFile({ ...makeReportFile(), format: 99 })).toEqual({ ok: false, reason: 'neuer' });
	});

	test('missing or non-integer format is broken', () => {
		const { format: _drop, ...ohneFormat } = makeReportFile();
		const broken = [ohneFormat, ...[1.5, '1', 0, -1, null, NaN, true].map((format) => ({ ...makeReportFile(), format }))];
		for (const b of broken) expect(upgradeFile(b)).toEqual({ ok: false, reason: 'kaputt' });
	});

	test('input that is not a plain object is broken', () => {
		for (const b of [null, undefined, 1, 'x', [], [makeReportFile()]]) {
			expect(upgradeFile(b)).toEqual({ ok: false, reason: 'kaputt' });
		}
	});

	describe('step rule: reject inputs that already carry an introduced field', () => {
		const step = (introduces: string[]): UpgradeStep => ({ from: 1, introduces, apply: (i) => ({ ...i }) });

		test('top-level field the step introduces is broken', () => {
			const f = { ...makeReportFile(), neu: 1 };
			expect(upgradeFile(f, [step(['neu'])], 2)).toEqual({ ok: false, reason: 'kaputt' });
		});

		test('without the field the input is lifted', () => {
			const f = makeReportFile();
			expect(upgradeFile(structuredClone(f), [step(['neu'])], 2)).toEqual({ ok: true, value: { ...f, format: 2 } });
		});

		test('path introduces checks the nested level', () => {
			const f = makeReportFile();
			const bad = { ...f, report: { ...f.report, neu: 1 } };
			expect(upgradeFile(bad, [step(['report.neu'])], 2)).toEqual({ ok: false, reason: 'kaputt' });
			expect(upgradeFile({ ...f, neu: 1 }, [step(['report.neu'])], 2).ok).toBe(true);
			expect(upgradeFile(f, [step(['report.neu'])], 2).ok).toBe(true);
		});

		test('a field only a later step introduces is checked when that step runs', () => {
			const s2: UpgradeStep = { from: 2, introduces: ['spaeter'], apply: (i) => ({ ...i }) };
			const f = { ...makeReportFile(), spaeter: true };
			expect(upgradeFile(f, [step(['neu']), s2], 3)).toEqual({ ok: false, reason: 'kaputt' });
		});

		test('prototype names are not own fields', () => {
			expect(upgradeFile(makeReportFile(), [step(['toString'])], 2).ok).toBe(true);
		});
	});
});
