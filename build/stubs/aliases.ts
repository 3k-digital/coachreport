import { fileURLToPath } from 'node:url';
import type { Alias } from 'vite';

/** Bundle-time replacements of packages (ticket 84). Used by vite.config.ts and its test. */
export const bundleAliases: Alias[] = [{ find: /^fast-png$/, replacement: fileURLToPath(new URL('./fast-png.ts', import.meta.url)) }];
