// What the head of every page says about the instance (spec 12.2, 13.3): title, theme colour and noindex.

import type { Scheme } from './app/scheme.ts';

/**
 * Per colour scheme (spec 2, 4.3): the ground of the sheet for the instance, ink in both for the test
 * instance (spec 13.3). The manifest knows one colour and takes the light one.
 */
export const THEME_COLOR = {
	instanz: { hell: '#ffffff', dunkel: '#14181c' },
	test: { hell: '#14181c', dunkel: '#14181c' }
} as const;

export interface InstanceHead {
	title: string;
	themeColor: Record<Scheme, string>;
	noindex: boolean;
}

/** `station`: the open one of a report. SvelteKit reads the title out after every change of the page, and the history lists it. */
export function headFor(cfg: { name: string; testinstanz: boolean }, station?: string): InstanceHead {
	return {
		title: [cfg.testinstanz && 'Test', station, cfg.name].filter(Boolean).join(' · '),
		themeColor: cfg.testinstanz ? THEME_COLOR.test : THEME_COLOR.instanz,
		noindex: cfg.testinstanz
	};
}
