import { expect, test } from 'bun:test';
import { DEV_PLACEHOLDERS } from './instance-env.ts';

// A report file written under `vite dev` carries this address as `instanz`; loading it checks for https://
// (spec 8.6), so the placeholder must pass that rule.
test('the development placeholder for the instance address is an https address', () => {
	expect(DEV_PLACEHOLDERS.PUBLIC_INSTANZ_ADRESSE).toStartWith('https://');
});
