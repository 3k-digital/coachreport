import { expect, test } from 'bun:test';
import { broadcast, onBroadcast } from './channel.ts';

test('the own window hears its broadcast too, but only after the caller returned', async () => {
	const heard: unknown[] = [];
	const off = onBroadcast((msg) => heard.push(msg));
	broadcast({ kind: 'reports-geaendert' });
	expect(heard).toEqual([]);
	await Promise.resolve();
	expect(heard).toEqual([{ kind: 'reports-geaendert' }]);
	off();
	broadcast({ kind: 'reports-geaendert' });
	await Promise.resolve();
	expect(heard).toHaveLength(1);
});
