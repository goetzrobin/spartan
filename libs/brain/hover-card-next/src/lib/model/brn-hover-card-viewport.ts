import type { BrnTriggerId } from '@spartan-ng/brain/popover-next';

export interface BrnHoverCardSize {
	readonly width: number;
	readonly height: number;
}

export interface BrnHoverCardPoint {
	readonly x: number;
	readonly y: number;
}

export interface BrnHoverCardShown<Snapshot> {
	readonly trigger: BrnTriggerId;
	readonly payload: unknown;
	readonly payloadPending: boolean;
	readonly snapshot: Snapshot;
	readonly size: BrnHoverCardSize;
}

export interface BrnHoverCardPrevious<Snapshot> {
	readonly snapshot: Snapshot;
	readonly size: BrnHoverCardSize;
}

export type BrnHoverCardMorphPhase = 'starting' | 'ending';

export type BrnHoverCardViewportState<Snapshot> =
	| { readonly kind: 'empty'; readonly remounts: number; readonly morphs: number }
	| {
			readonly kind: 'still';
			readonly remounts: number;
			readonly morphs: number;
			readonly shown: BrnHoverCardShown<Snapshot>;
	  }
	| {
			readonly kind: 'morphing';
			readonly remounts: number;
			readonly morphs: number;
			readonly shown: BrnHoverCardShown<Snapshot>;
			readonly previous: BrnHoverCardPrevious<Snapshot>;
			readonly phase: BrnHoverCardMorphPhase;
	  };

export type BrnHoverCardViewportEvent<Snapshot> =
	| {
			readonly type: 'content-rendered';
			readonly trigger: BrnTriggerId;
			readonly payload: unknown;
			readonly snapshot: Snapshot;
			readonly size: BrnHoverCardSize;
	  }
	| { readonly type: 'content-closed' }
	| { readonly type: 'starting-style-committed'; readonly morph: number }
	| { readonly type: 'animations-finished'; readonly morph: number };

export type BrnHoverCardViewportCommand =
	| { readonly type: 'commit-starting-style'; readonly morph: number }
	| { readonly type: 'await-animations'; readonly morph: number };

export interface BrnHoverCardViewportStep<Snapshot> {
	readonly state: BrnHoverCardViewportState<Snapshot>;
	readonly commands: readonly BrnHoverCardViewportCommand[];
}

export type BrnHoverCardViewportView<Snapshot> =
	| { readonly kind: 'plain' }
	| {
			readonly kind: 'morph';
			readonly previous: BrnHoverCardPrevious<Snapshot>;
			readonly phase: BrnHoverCardMorphPhase;
	  };

type Rendered<Snapshot> = Extract<BrnHoverCardViewportEvent<Snapshot>, { type: 'content-rendered' }>;
type Showing<Snapshot> = Exclude<BrnHoverCardViewportState<Snapshot>, { kind: 'empty' }>;

const ACTIVATION_TOLERANCE_PX = 5;

export function initialBrnHoverCardViewportState<Snapshot>(): BrnHoverCardViewportState<Snapshot> {
	return { kind: 'empty', remounts: 0, morphs: 0 };
}

function unchanged<Snapshot>(state: BrnHoverCardViewportState<Snapshot>): BrnHoverCardViewportStep<Snapshot> {
	return { state, commands: [] };
}

function shownOf<Snapshot>(event: Rendered<Snapshot>, payloadPending: boolean): BrnHoverCardShown<Snapshot> {
	return {
		trigger: event.trigger,
		payload: event.payload,
		payloadPending,
		snapshot: event.snapshot,
		size: event.size,
	};
}

function startMorph<Snapshot>(
	state: Showing<Snapshot>,
	previous: BrnHoverCardPrevious<Snapshot>,
	shown: BrnHoverCardShown<Snapshot>,
	remounts: number,
): BrnHoverCardViewportStep<Snapshot> {
	const morph = state.morphs + 1;
	return {
		state: { kind: 'morphing', remounts, morphs: morph, shown, previous, phase: 'starting' },
		commands: [{ type: 'commit-starting-style', morph }],
	};
}

function rendered<Snapshot>(state: Showing<Snapshot>, event: Rendered<Snapshot>): BrnHoverCardViewportStep<Snapshot> {
	const before = state.shown;
	if (event.trigger !== before.trigger) {
		const previous = { snapshot: before.snapshot, size: before.size };
		return startMorph(state, previous, shownOf(event, event.payload === before.payload), state.remounts);
	}
	const lagged = before.payloadPending && event.payload !== before.payload;
	if (!lagged) return { state: { ...state, shown: shownOf(event, before.payloadPending) }, commands: [] };
	const shown = shownOf(event, false);
	switch (state.kind) {
		case 'still': {
			return { state: { ...state, remounts: state.remounts + 1, shown }, commands: [] };
		}
		case 'morphing': {
			return startMorph(state, state.previous, shown, state.remounts + 1);
		}
	}
}

type Kind<Snapshot, K extends BrnHoverCardViewportState<Snapshot>['kind']> = Extract<
	BrnHoverCardViewportState<Snapshot>,
	{ kind: K }
>;

function closed<Snapshot>(state: Showing<Snapshot>): BrnHoverCardViewportStep<Snapshot> {
	return { state: { kind: 'empty', remounts: state.remounts, morphs: state.morphs }, commands: [] };
}

function fromEmpty<Snapshot>(
	state: Kind<Snapshot, 'empty'>,
	event: BrnHoverCardViewportEvent<Snapshot>,
): BrnHoverCardViewportStep<Snapshot> {
	switch (event.type) {
		case 'content-rendered': {
			return { state: { ...state, kind: 'still', shown: shownOf(event, false) }, commands: [] };
		}
		case 'content-closed':
		case 'starting-style-committed':
		case 'animations-finished': {
			return unchanged(state);
		}
	}
}

function fromStill<Snapshot>(
	state: Kind<Snapshot, 'still'>,
	event: BrnHoverCardViewportEvent<Snapshot>,
): BrnHoverCardViewportStep<Snapshot> {
	switch (event.type) {
		case 'content-rendered': {
			return rendered(state, event);
		}
		case 'content-closed': {
			return closed(state);
		}
		case 'starting-style-committed':
		case 'animations-finished': {
			return unchanged(state);
		}
	}
}

function fromMorphing<Snapshot>(
	state: Kind<Snapshot, 'morphing'>,
	event: BrnHoverCardViewportEvent<Snapshot>,
): BrnHoverCardViewportStep<Snapshot> {
	switch (event.type) {
		case 'content-rendered': {
			return rendered(state, event);
		}
		case 'content-closed': {
			return closed(state);
		}
		case 'starting-style-committed': {
			if (event.morph !== state.morphs || state.phase !== 'starting') return unchanged(state);
			return {
				state: { ...state, phase: 'ending' },
				commands: [{ type: 'await-animations', morph: event.morph }],
			};
		}
		case 'animations-finished': {
			if (event.morph !== state.morphs || state.phase !== 'ending') return unchanged(state);
			return {
				state: { kind: 'still', remounts: state.remounts, morphs: state.morphs, shown: state.shown },
				commands: [],
			};
		}
	}
}

export function nextBrnHoverCardViewportState<Snapshot>(
	state: BrnHoverCardViewportState<Snapshot>,
	event: BrnHoverCardViewportEvent<Snapshot>,
): BrnHoverCardViewportStep<Snapshot> {
	switch (state.kind) {
		case 'empty': {
			return fromEmpty(state, event);
		}
		case 'still': {
			return fromStill(state, event);
		}
		case 'morphing': {
			return fromMorphing(state, event);
		}
	}
}

export function brnHoverCardViewportView<Snapshot>(
	state: BrnHoverCardViewportState<Snapshot>,
	openTrigger: BrnTriggerId | null,
): BrnHoverCardViewportView<Snapshot> {
	switch (state.kind) {
		case 'empty': {
			return { kind: 'plain' };
		}
		case 'still': {
			if (openTrigger === null || openTrigger === state.shown.trigger) return { kind: 'plain' };
			return { kind: 'morph', previous: state.shown, phase: 'starting' };
		}
		case 'morphing': {
			if (openTrigger === null || openTrigger === state.shown.trigger) {
				return { kind: 'morph', previous: state.previous, phase: state.phase };
			}
			return { kind: 'morph', previous: state.shown, phase: 'starting' };
		}
	}
}

export function brnHoverCardContentKey(
	state: BrnHoverCardViewportState<unknown>,
	anchorTrigger: BrnTriggerId | null,
): string {
	return `${anchorTrigger ?? ''}:${state.remounts}`;
}

function towards(value: number, positive: string, negative: string): string {
	if (value > ACTIVATION_TOLERANCE_PX) return positive;
	if (value < -ACTIVATION_TOLERANCE_PX) return negative;
	return '';
}

export function brnHoverCardActivationDirection(from: BrnHoverCardPoint, to: BrnHoverCardPoint): string {
	return `${towards(to.x - from.x, 'right', 'left')} ${towards(to.y - from.y, 'down', 'up')}`;
}
