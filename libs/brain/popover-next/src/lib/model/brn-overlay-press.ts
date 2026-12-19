import { type BrnMs, brnMs } from '@spartan-ng/brain/core/pure';

export type BrnOverlayPointer<Node> =
	| { readonly kind: 'idle' }
	| { readonly kind: 'down'; readonly path: readonly Node[] }
	| { readonly kind: 'released'; readonly path: readonly Node[] }
	| { readonly kind: 'canceled' };

export interface BrnOverlayPressState<Node, Overlay> {
	readonly pointer: BrnOverlayPointer<Node>;
	readonly seen: readonly Overlay[];
}

export type BrnOverlayPressEvent<Node, Overlay> =
	| {
			readonly type: 'pointer-down';
			readonly path: readonly Node[];
			readonly button: BrnOverlayPressButton;
			readonly open: readonly Overlay[];
	  }
	| { readonly type: 'pointer-up' }
	| { readonly type: 'pointer-cancel' }
	| { readonly type: 'click' }
	| { readonly type: 'press-end-elapsed' }
	| { readonly type: 'overlay-registered'; readonly overlay: Overlay }
	| { readonly type: 'tree-emptied' };

export type BrnOverlayPressButton = 'primary' | 'other';

export type BrnOverlayPressTimer = 'press-end';

export type BrnOverlayPressCommand =
	| { readonly type: 'start-timer'; readonly timer: BrnOverlayPressTimer; readonly ms: BrnMs }
	| { readonly type: 'cancel-timer'; readonly timer: BrnOverlayPressTimer };

export type BrnOverlayPressResult<Node, Overlay> =
	| { readonly kind: 'none' }
	| { readonly kind: 'click'; readonly start: readonly Node[] | null; readonly seen: readonly Overlay[] };

export interface BrnOverlayPressStep<Node, Overlay> {
	readonly state: BrnOverlayPressState<Node, Overlay>;
	readonly commands: readonly BrnOverlayPressCommand[];
	readonly result: BrnOverlayPressResult<Node, Overlay>;
}

const PRESS_END_MS = brnMs(0);
const CANCEL: BrnOverlayPressCommand = { type: 'cancel-timer', timer: 'press-end' };
const START: BrnOverlayPressCommand = { type: 'start-timer', timer: 'press-end', ms: PRESS_END_MS };
const NONE = { kind: 'none' } as const;

export function brnInitialOverlayPress<Node, Overlay>(): BrnOverlayPressState<Node, Overlay> {
	return { pointer: { kind: 'idle' }, seen: [] };
}

function stepOf<Node, Overlay>(
	state: BrnOverlayPressState<Node, Overlay>,
	commands: readonly BrnOverlayPressCommand[] = [],
): BrnOverlayPressStep<Node, Overlay> {
	return { state, commands, result: NONE };
}

function union<Overlay>(seen: readonly Overlay[], open: readonly Overlay[]): readonly Overlay[] {
	return [...seen, ...open.filter((overlay) => !seen.includes(overlay))];
}

export function brnOverlayPressPath<Node, Overlay>(state: BrnOverlayPressState<Node, Overlay>): readonly Node[] | null {
	switch (state.pointer.kind) {
		case 'down':
		case 'released': {
			return state.pointer.path;
		}
		case 'idle':
		case 'canceled': {
			return null;
		}
	}
}

function released<Node, Overlay>(state: BrnOverlayPressState<Node, Overlay>): BrnOverlayPressStep<Node, Overlay> {
	switch (state.pointer.kind) {
		case 'down':
		case 'released': {
			return stepOf({ ...state, pointer: { kind: 'released', path: state.pointer.path } }, [CANCEL, START]);
		}
		case 'idle':
		case 'canceled': {
			return stepOf(state);
		}
	}
}

function ended<Node, Overlay>(state: BrnOverlayPressState<Node, Overlay>): BrnOverlayPressStep<Node, Overlay> {
	switch (state.pointer.kind) {
		case 'released':
		case 'canceled': {
			return stepOf({ ...state, pointer: { kind: 'idle' } });
		}
		case 'idle':
		case 'down': {
			return stepOf(state);
		}
	}
}

export function nextBrnOverlayPress<Node, Overlay>(
	state: BrnOverlayPressState<Node, Overlay>,
	event: BrnOverlayPressEvent<Node, Overlay>,
): BrnOverlayPressStep<Node, Overlay> {
	switch (event.type) {
		case 'pointer-down': {
			if (event.button === 'other') return stepOf({ ...state, pointer: { kind: 'idle' } }, [CANCEL]);
			return stepOf({ pointer: { kind: 'down', path: event.path }, seen: union(state.seen, event.open) }, [CANCEL]);
		}
		case 'pointer-up': {
			return released(state);
		}
		case 'pointer-cancel': {
			return stepOf({ pointer: { kind: 'canceled' }, seen: [] }, [CANCEL, START]);
		}
		case 'click': {
			return {
				state: { ...state, pointer: { kind: 'idle' } },
				commands: [CANCEL],
				result: { kind: 'click', start: brnOverlayPressPath(state), seen: state.seen },
			};
		}
		case 'press-end-elapsed': {
			return ended(state);
		}
		case 'overlay-registered': {
			return stepOf({ ...state, seen: state.seen.filter((overlay) => overlay !== event.overlay) });
		}
		case 'tree-emptied': {
			return stepOf(brnInitialOverlayPress(), [CANCEL]);
		}
	}
}

export type BrnOverlayPressOutsideEvent = never;
