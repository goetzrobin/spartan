import type { BrnPx } from '@spartan-ng/brain/core';
import type { BrnTriggerId } from '@spartan-ng/brain/popover-next';

export interface BrnHoverCardPoint {
	readonly x: BrnPx;
	readonly y: BrnPx;
}

export interface BrnHoverCardPrevious<Snapshot> {
	readonly morph: number;
	readonly snapshot: Snapshot;
	readonly width: BrnPx;
	readonly height: BrnPx;
}

export type BrnHoverCardMorphPhase = 'starting' | 'ending';

export type BrnHoverCardMorph<Snapshot> =
	| { readonly kind: 'still' }
	| {
			readonly kind: 'morphing';
			readonly previous: BrnHoverCardPrevious<Snapshot>;
			readonly phase: BrnHoverCardMorphPhase;
	  };

export type BrnHoverCardPayloadWait =
	{ readonly kind: 'settled' } | { readonly kind: 'pending'; readonly stale: unknown };

export interface BrnHoverCardViewportState<Snapshot> {
	readonly shown: BrnTriggerId | null;
	readonly showing: boolean;
	readonly switches: number;
	readonly morphs: number;
	readonly direction: string | null;
	readonly payload: BrnHoverCardPayloadWait;
	readonly morph: BrnHoverCardMorph<Snapshot>;
}

export interface BrnHoverCardCapture<Snapshot> {
	readonly snapshot: Snapshot;
	readonly width: BrnPx;
	readonly height: BrnPx;
	readonly from: BrnHoverCardPoint | null;
	readonly to: BrnHoverCardPoint | null;
}

export type BrnHoverCardCaptured<Snapshot> =
	{ readonly kind: 'none' } | ({ readonly kind: 'taken' } & BrnHoverCardCapture<Snapshot>);

export type BrnHoverCardViewportEvent<Snapshot> =
	| {
			readonly type: 'shown-changed';
			readonly to: BrnTriggerId | null;
			readonly open: boolean;
			readonly payload: unknown;
			readonly previousPayload: unknown;
			readonly captured: BrnHoverCardCaptured<Snapshot>;
	  }
	| { readonly type: 'current-mounted' }
	| { readonly type: 'frame-painted'; readonly morph: number }
	| { readonly type: 'animations-finished'; readonly morph: number };

export type BrnHoverCardViewportCommand =
	| { readonly type: 'await-frame'; readonly morph: number }
	| { readonly type: 'await-animations'; readonly morph: number };

export interface BrnHoverCardViewportStep<Snapshot> {
	readonly state: BrnHoverCardViewportState<Snapshot>;
	readonly commands: readonly BrnHoverCardViewportCommand[];
}

const ACTIVATION_TOLERANCE_PX = 5;

export function initialBrnHoverCardViewportState<Snapshot>(): BrnHoverCardViewportState<Snapshot> {
	return {
		shown: null,
		showing: false,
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

export function brnHoverCardActivationDirection(from: BrnHoverCardPoint, to: BrnHoverCardPoint): string {
	return `${towards(to.x - from.x, 'right', 'left')} ${towards(to.y - from.y, 'down', 'up')}`;
}

function unchanged<Snapshot>(state: BrnHoverCardViewportState<Snapshot>): BrnHoverCardViewportStep<Snapshot> {
	return { state, commands: [] };
}

function startMorph<Snapshot>(
	state: BrnHoverCardViewportState<Snapshot>,
	previous: Omit<BrnHoverCardPrevious<Snapshot>, 'morph'>,
): BrnHoverCardViewportStep<Snapshot> {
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

function directionOf<Snapshot>(state: BrnHoverCardViewportState<Snapshot>, capture: BrnHoverCardCapture<Snapshot>) {
	return capture.from === null || capture.to === null
		? state.direction
		: brnHoverCardActivationDirection(capture.from, capture.to);
}

function shownChanged<Snapshot>(
	state: BrnHoverCardViewportState<Snapshot>,
	event: Extract<BrnHoverCardViewportEvent<Snapshot>, { type: 'shown-changed' }>,
): BrnHoverCardViewportStep<Snapshot> {
	if (event.to === null) {
		return event.open ? unchanged(state) : unchanged({ ...state, showing: false, morph: { kind: 'still' } });
	}
	if (event.to === state.shown) return unchanged({ ...state, showing: true });
	const switched: BrnHoverCardViewportState<Snapshot> = {
		...state,
		shown: event.to,
		showing: true,
		switches: state.switches + 1,
		payload: event.payload === event.previousPayload ? { kind: 'pending', stale: event.payload } : { kind: 'settled' },
	};
	if (!state.showing) return unchanged({ ...switched, morph: { kind: 'still' } });
	switch (event.captured.kind) {
		case 'none': {
			return unchanged({ ...switched, morph: { kind: 'still' } });
		}
		case 'taken': {
			const { snapshot, width, height } = event.captured;
			return startMorph({ ...switched, direction: directionOf(state, event.captured) }, { snapshot, width, height });
		}
	}
}

function currentMounted<Snapshot>(state: BrnHoverCardViewportState<Snapshot>): BrnHoverCardViewportStep<Snapshot> {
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
	state: BrnHoverCardViewportState<Snapshot>,
	morph: number,
): BrnHoverCardViewportStep<Snapshot> {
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
	state: BrnHoverCardViewportState<Snapshot>,
	morph: number,
): BrnHoverCardViewportStep<Snapshot> {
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

export function nextBrnHoverCardViewportState<Snapshot>(
	state: BrnHoverCardViewportState<Snapshot>,
	event: BrnHoverCardViewportEvent<Snapshot>,
): BrnHoverCardViewportStep<Snapshot> {
	switch (event.type) {
		case 'shown-changed': {
			return shownChanged(state, event);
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

export function brnHoverCardContentKey(state: BrnHoverCardViewportState<unknown>, payload: unknown): string {
	switch (state.payload.kind) {
		case 'settled': {
			return `${state.switches}`;
		}
		case 'pending': {
			return payload === state.payload.stale ? `${state.switches}` : `${state.switches}:late`;
		}
	}
}

export function brnHoverCardTransitioning(state: BrnHoverCardViewportState<unknown>): boolean {
	return state.morph.kind === 'morphing';
}

export function brnHoverCardMorphPhase(state: BrnHoverCardViewportState<unknown>): BrnHoverCardMorphPhase | null {
	switch (state.morph.kind) {
		case 'still': {
			return null;
		}
		case 'morphing': {
			return state.morph.phase;
		}
	}
}

export function brnHoverCardPrevious<Snapshot>(
	state: BrnHoverCardViewportState<Snapshot>,
): readonly BrnHoverCardPrevious<Snapshot>[] {
	switch (state.morph.kind) {
		case 'still': {
			return [];
		}
		case 'morphing': {
			return [state.morph.previous];
		}
	}
}
