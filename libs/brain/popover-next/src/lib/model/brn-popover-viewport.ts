import type { BrnPx } from '@spartan-ng/brain/core';
import type { BrnTriggerId } from './brn-popover-model';

export interface BrnPopoverViewportPoint {
	readonly x: BrnPx;
	readonly y: BrnPx;
}

export interface BrnPopoverViewportPrevious<Snapshot> {
	readonly morph: number;
	readonly snapshot: Snapshot;
	readonly width: BrnPx;
	readonly height: BrnPx;
}

export type BrnPopoverViewportMorphPhase = 'starting' | 'ending';

export type BrnPopoverViewportMorph<Snapshot> =
	| { readonly kind: 'still' }
	| {
			readonly kind: 'morphing';
			readonly previous: BrnPopoverViewportPrevious<Snapshot>;
			readonly phase: BrnPopoverViewportMorphPhase;
	  };

export type BrnPopoverViewportPayloadWait =
	{ readonly kind: 'settled' } | { readonly kind: 'pending'; readonly stale: unknown };

export type BrnPopoverViewportShown =
	| { readonly kind: 'never' }
	| { readonly kind: 'hidden'; readonly trigger: BrnTriggerId }
	| { readonly kind: 'showing'; readonly trigger: BrnTriggerId };

export interface BrnPopoverViewportState<Snapshot> {
	readonly shown: BrnPopoverViewportShown;
	readonly switches: number;
	readonly morphs: number;
	readonly direction: string | null;
	readonly payload: BrnPopoverViewportPayloadWait;
	readonly morph: BrnPopoverViewportMorph<Snapshot>;
}

export interface BrnPopoverViewportCapture<Snapshot> {
	readonly snapshot: Snapshot;
	readonly width: BrnPx;
	readonly height: BrnPx;
	readonly from: BrnPopoverViewportPoint | null;
	readonly to: BrnPopoverViewportPoint | null;
}

export type BrnPopoverViewportCaptured<Snapshot> =
	{ readonly kind: 'none' } | ({ readonly kind: 'taken' } & BrnPopoverViewportCapture<Snapshot>);

export type BrnPopoverViewportEvent<Snapshot> =
	| {
			readonly type: 'trigger-shown';
			readonly trigger: BrnTriggerId;
			readonly payload: unknown;
			readonly previousPayload: unknown;
			readonly captured: BrnPopoverViewportCaptured<Snapshot>;
	  }
	| { readonly type: 'owner-gone' }
	| { readonly type: 'popup-closed' }
	| { readonly type: 'current-mounted' }
	| { readonly type: 'frame-painted'; readonly morph: number }
	| { readonly type: 'animations-finished'; readonly morph: number };

export type BrnPopoverViewportCommand =
	| { readonly type: 'await-frame'; readonly morph: number }
	| { readonly type: 'await-animations'; readonly morph: number };

export interface BrnPopoverViewportStep<Snapshot> {
	readonly state: BrnPopoverViewportState<Snapshot>;
	readonly commands: readonly BrnPopoverViewportCommand[];
}

const ACTIVATION_TOLERANCE_PX = 5;

export function initialBrnPopoverViewportState<Snapshot>(): BrnPopoverViewportState<Snapshot> {
	return {
		shown: { kind: 'never' },
		switches: 0,
		morphs: 0,
		direction: null,
		payload: { kind: 'settled' },
		morph: { kind: 'still' },
	};
}

function towards(value: number, positive: string, negative: string): string {
	if (value > ACTIVATION_TOLERANCE_PX) return positive;
	if (value < -ACTIVATION_TOLERANCE_PX) return negative;
	return '';
}

export function brnPopoverViewportActivationDirection(
	from: BrnPopoverViewportPoint,
	to: BrnPopoverViewportPoint,
): string {
	return `${towards(to.x - from.x, 'right', 'left')} ${towards(to.y - from.y, 'down', 'up')}`;
}

function unchanged<Snapshot>(state: BrnPopoverViewportState<Snapshot>): BrnPopoverViewportStep<Snapshot> {
	return { state, commands: [] };
}

function startMorph<Snapshot>(
	state: BrnPopoverViewportState<Snapshot>,
	previous: Omit<BrnPopoverViewportPrevious<Snapshot>, 'morph'>,
): BrnPopoverViewportStep<Snapshot> {
	const morph = state.morphs + 1;
	return {
		state: {
			...state,
			morphs: morph,
			morph: { kind: 'morphing', previous: { ...previous, morph }, phase: 'starting' },
		},
		commands: [{ type: 'await-frame', morph }],
	};
}

function directionOf<Snapshot>(state: BrnPopoverViewportState<Snapshot>, capture: BrnPopoverViewportCapture<Snapshot>) {
	return capture.from === null || capture.to === null
		? state.direction
		: brnPopoverViewportActivationDirection(capture.from, capture.to);
}

export function brnPopoverViewportShowing(state: BrnPopoverViewportState<unknown>): BrnTriggerId | null {
	switch (state.shown.kind) {
		case 'never':
		case 'hidden': {
			return null;
		}
		case 'showing': {
			return state.shown.trigger;
		}
	}
}

function lastShown(shown: BrnPopoverViewportShown): BrnTriggerId | null {
	switch (shown.kind) {
		case 'never': {
			return null;
		}
		case 'hidden':
		case 'showing': {
			return shown.trigger;
		}
	}
}

function popupClosed<Snapshot>(state: BrnPopoverViewportState<Snapshot>): BrnPopoverViewportStep<Snapshot> {
	switch (state.shown.kind) {
		case 'never':
		case 'hidden': {
			return unchanged({ ...state, morph: { kind: 'still' } });
		}
		case 'showing': {
			return unchanged({ ...state, shown: { kind: 'hidden', trigger: state.shown.trigger }, morph: { kind: 'still' } });
		}
	}
}

function triggerShown<Snapshot>(
	state: BrnPopoverViewportState<Snapshot>,
	event: Extract<BrnPopoverViewportEvent<Snapshot>, { type: 'trigger-shown' }>,
): BrnPopoverViewportStep<Snapshot> {
	const shown: BrnPopoverViewportShown = { kind: 'showing', trigger: event.trigger };
	if (event.trigger === lastShown(state.shown)) return unchanged({ ...state, shown });
	const switched: BrnPopoverViewportState<Snapshot> = {
		...state,
		shown,
		switches: state.switches + 1,
		payload: event.payload === event.previousPayload ? { kind: 'pending', stale: event.payload } : { kind: 'settled' },
	};
	switch (state.shown.kind) {
		case 'never':
		case 'hidden': {
			return unchanged({ ...switched, morph: { kind: 'still' } });
		}
		case 'showing': {
			switch (event.captured.kind) {
				case 'none': {
					return unchanged({ ...switched, morph: { kind: 'still' } });
				}
				case 'taken': {
					const { snapshot, width, height } = event.captured;
					return startMorph(
						{ ...switched, direction: directionOf(state, event.captured) },
						{ snapshot, width, height },
					);
				}
			}
		}
	}
}

function currentMounted<Snapshot>(state: BrnPopoverViewportState<Snapshot>): BrnPopoverViewportStep<Snapshot> {
	switch (state.morph.kind) {
		case 'still': {
			return unchanged(state);
		}
		case 'morphing': {
			if (state.morph.phase === 'starting') return unchanged(state);
			const morph = state.morphs + 1;
			return {
				state: {
					...state,
					morphs: morph,
					morph: { kind: 'morphing', previous: state.morph.previous, phase: 'starting' },
				},
				commands: [{ type: 'await-frame', morph }],
			};
		}
	}
}

function framePainted<Snapshot>(
	state: BrnPopoverViewportState<Snapshot>,
	morph: number,
): BrnPopoverViewportStep<Snapshot> {
	switch (state.morph.kind) {
		case 'still': {
			return unchanged(state);
		}
		case 'morphing': {
			if (morph !== state.morphs || state.morph.phase !== 'starting') return unchanged(state);
			return {
				state: { ...state, morph: { ...state.morph, phase: 'ending' } },
				commands: [{ type: 'await-animations', morph }],
			};
		}
	}
}

function animationsFinished<Snapshot>(
	state: BrnPopoverViewportState<Snapshot>,
	morph: number,
): BrnPopoverViewportStep<Snapshot> {
	switch (state.morph.kind) {
		case 'still': {
			return unchanged(state);
		}
		case 'morphing': {
			if (morph !== state.morphs || state.morph.phase !== 'ending') return unchanged(state);
			return unchanged({ ...state, morph: { kind: 'still' } });
		}
	}
}

export function nextBrnPopoverViewportState<Snapshot>(
	state: BrnPopoverViewportState<Snapshot>,
	event: BrnPopoverViewportEvent<Snapshot>,
): BrnPopoverViewportStep<Snapshot> {
	switch (event.type) {
		case 'trigger-shown': {
			return triggerShown(state, event);
		}
		case 'owner-gone': {
			return unchanged(state);
		}
		case 'popup-closed': {
			return popupClosed(state);
		}
		case 'current-mounted': {
			return currentMounted(state);
		}
		case 'frame-painted': {
			return framePainted(state, event.morph);
		}
		case 'animations-finished': {
			return animationsFinished(state, event.morph);
		}
	}
}
