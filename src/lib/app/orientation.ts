/** What tells a phone held sideways from a flat window (spec 6.6; spec 2, 6.4). */
export type SidewaysEnv = {
	/** The screen is in landscape according to the screen orientation. */
	landscape: boolean;
	/** Height of the window area in CSS px. */
	height: number;
	/** The primary pointer is a finger (`pointer: coarse`). */
	coarse: boolean;
};

/** All three conditions together: landscape, window area below 500 px high, finger as primary pointer. */
export function isHeldSideways(env: SidewaysEnv): boolean {
	return env.landscape && env.height < 500 && env.coarse;
}

/** Reads the current environment in the browser. */
export function readSidewaysEnv(): SidewaysEnv {
	const type = screen.orientation?.type;
	return {
		landscape: type ? type.startsWith('landscape') : matchMedia('(orientation: landscape)').matches,
		height: window.innerHeight,
		coarse: matchMedia('(pointer: coarse)').matches
	};
}

/** Calls `onChange` with the current value and on every change; returns the function that stops watching. */
export function watchSideways(onChange: (sideways: boolean) => void): () => void {
	const coarse = matchMedia('(pointer: coarse)');
	const update = () => onChange(isHeldSideways(readSidewaysEnv()));
	update();
	window.addEventListener('resize', update);
	screen.orientation?.addEventListener('change', update);
	coarse.addEventListener('change', update);
	return () => {
		window.removeEventListener('resize', update);
		screen.orientation?.removeEventListener('change', update);
		coarse.removeEventListener('change', update);
	};
}
