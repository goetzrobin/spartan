import { type BrnMs, brnMs } from '@spartan-ng/brain/core/pure';
import { brnOverlayClickedOn } from './brn-overlay-press-derived';
import {
	type BrnOverlayIgnore,
	brnOverlayIgnoresConsumed,
	brnOverlayReleaseIgnores,
} from './brn-overlay-press-ignores';
import type { BrnOverlayPressInput } from './brn-overlay-press-policy';
import {
	type BrnOverlayTouch,
	type BrnOverlayTouchMoved,
	type BrnOverlayTouchStart,
	type BrnOverlayTouchStarted,
	brnOverlayTapped,
	brnOverlayTouchEnded,
	brnOverlayTouchHeld,
	brnOverlayTouchMoved,
	brnOverlayTouchStarted,
	brnOverlayTouchWithout,
} from './brn-overlay-touch';

export type BrnOverlayPointer<Node, Overlay, Press> =
	| { readonly kind: 'idle' }
	| {
			readonly kind: 'down';
			readonly path: readonly Node[];
			readonly inside: readonly Overlay[];
			readonly press: Press;
			readonly on: BrnOverlayPressSpot;
	  }
	| {
			readonly kind: 'released';
			readonly path: readonly Node[];
			readonly within: readonly Overlay[];
			readonly on: BrnOverlayPressSpot;
	  }
	| { readonly kind: 'canceled' };

export interface BrnOverlayPage<Node, Overlay> {
	readonly overlay: Overlay;
	readonly present: readonly Node[];
}

export interface BrnOverlayPressState<Node, Overlay, Press> {
	readonly input: BrnOverlayPressInput;
	readonly pointer: BrnOverlayPointer<Node, Overlay, Press>;
	readonly seen: readonly Overlay[];
	readonly ignores: readonly BrnOverlayIgnore<Overlay>[];
	readonly pages: readonly BrnOverlayPage<Node, Overlay>[];
	readonly touch: BrnOverlayTouch<Node, Overlay>;
}

export type BrnOverlayPressSpot = 'content' | 'scrollbar';

export type BrnOverlayClickSource = 'pointer' | 'nothing';

export type BrnOverlayPressEvent<Node, Overlay, Press> =
	| {
			readonly type: 'pointer-down';
			readonly path: readonly Node[];
			readonly button: BrnOverlayPressButton;
			readonly open: readonly Overlay[];
			readonly inside: readonly Overlay[];
			readonly press: Press;
			readonly input: BrnOverlayPressInput;
			readonly sloppy: readonly Overlay[];
			readonly on: BrnOverlayPressSpot;
	  }
	| { readonly type: 'mouse-down'; readonly outside: readonly Overlay[]; readonly on: BrnOverlayPressSpot }
	| { readonly type: 'pointer-up'; readonly within: readonly Overlay[]; readonly prevented: boolean }
	| { readonly type: 'pointer-cancel'; readonly prevented: boolean }
	| { readonly type: 'click'; readonly outside: readonly Overlay[]; readonly from: BrnOverlayClickSource }
	| { readonly type: 'press-end-elapsed' }
	| { readonly type: 'overlay-registered'; readonly overlay: Overlay; readonly present: readonly Node[] }
	| ({ readonly type: 'touch-started' } & BrnOverlayTouchStarted<Node, Overlay>)
	| ({ readonly type: 'touch-moved' } & BrnOverlayTouchMoved)
	| { readonly type: 'touch-ended'; readonly remaining: number }
	| { readonly type: 'touch-hold-elapsed' }
	| { readonly type: 'tree-emptied' };

export type BrnOverlayPressOutsideEvent = never;

export type BrnOverlayPressButton = 'primary' | 'other';

export type BrnOverlayPressTimer = 'press-end' | 'touch-hold';

export type BrnOverlayPressCommand =
	| { readonly type: 'start-timer'; readonly timer: BrnOverlayPressTimer; readonly ms: BrnMs }
	| { readonly type: 'cancel-timer'; readonly timer: BrnOverlayPressTimer };

export type BrnOverlayPressResult<Node, Overlay> =
	| { readonly kind: 'none' }
	| { readonly kind: 'click'; readonly closes: readonly Overlay[] }
	| { readonly kind: 'press'; readonly closes: readonly Overlay[] }
	| { readonly kind: 'tap'; readonly closes: readonly Overlay[] }
	| { readonly kind: 'dragged'; readonly start: BrnOverlayTouchStart<Node, Overlay> }
	| { readonly kind: 'lifted'; readonly start: BrnOverlayTouchStart<Node, Overlay> };

export interface BrnOverlayPressStep<Node, Overlay, Press> {
	readonly state: BrnOverlayPressState<Node, Overlay, Press>;
	readonly commands: readonly BrnOverlayPressCommand[];
	readonly result: BrnOverlayPressResult<Node, Overlay>;
}

const PRESS_END_MS = brnMs(0);
const TOUCH_HOLD_MS = brnMs(1000);
const CANCEL: BrnOverlayPressCommand = { type: 'cancel-timer', timer: 'press-end' };
const START: BrnOverlayPressCommand = { type: 'start-timer', timer: 'press-end', ms: PRESS_END_MS };
const CANCEL_HOLD: BrnOverlayPressCommand = { type: 'cancel-timer', timer: 'touch-hold' };
const START_HOLD: BrnOverlayPressCommand = { type: 'start-timer', timer: 'touch-hold', ms: TOUCH_HOLD_MS };
const NONE = { kind: 'none' } as const;
const NO_TOUCH = { kind: 'none' } as const;

export function brnInitialOverlayPress<Node, Overlay, Press>(): BrnOverlayPressState<Node, Overlay, Press> {
	return { input: 'mouse', pointer: { kind: 'idle' }, seen: [], ignores: [], pages: [], touch: { kind: 'none' } };
}

function stepOf<Node, Overlay, Press>(
	state: BrnOverlayPressState<Node, Overlay, Press>,
	commands: readonly BrnOverlayPressCommand[] = [],
): BrnOverlayPressStep<Node, Overlay, Press> {
	return { state, commands, result: NONE };
}

function union<Overlay>(seen: readonly Overlay[], open: readonly Overlay[]): readonly Overlay[] {
	return [...seen, ...open.filter((overlay) => !seen.includes(overlay))];
}

function closedOn<Overlay>(on: BrnOverlayPressSpot, reached: readonly Overlay[]): readonly Overlay[] {
	switch (on) {
		case 'content': {
			return reached;
		}
		case 'scrollbar': {
			return [];
		}
	}
}

function pressed<Node, Overlay, Press>(
	state: BrnOverlayPressState<Node, Overlay, Press>,
	event: Extract<BrnOverlayPressEvent<Node, Overlay, Press>, { type: 'pointer-down' }>,
): BrnOverlayPressStep<Node, Overlay, Press> {
	const ignores = state.ignores.filter((ignore) => event.inside.includes(ignore.overlay));
	const closes = closedOn(event.on, event.sloppy);
	const result = closes.length === 0 ? NONE : ({ kind: 'press', closes } as const);
	const next = { ...state, input: event.input, ignores };
	switch (event.button) {
		case 'other': {
			return { state: { ...next, pointer: { kind: 'idle' } }, commands: [CANCEL], result };
		}
		case 'primary': {
			const { path, inside, press, on } = event;
			const pointer = { kind: 'down', path, inside, press, on } as const;
			return { state: { ...next, pointer, seen: union(state.seen, event.open) }, commands: [CANCEL], result };
		}
	}
}

function released<Node, Overlay, Press>(
	state: BrnOverlayPressState<Node, Overlay, Press>,
	event: Extract<BrnOverlayPressEvent<Node, Overlay, Press>, { type: 'pointer-up' }>,
): BrnOverlayPressStep<Node, Overlay, Press> {
	const within = event.within;
	switch (state.pointer.kind) {
		case 'down': {
			const ignores = brnOverlayReleaseIgnores(state.ignores, state.pointer.inside, event);
			const pointer = { kind: 'released', path: state.pointer.path, within, on: state.pointer.on } as const;
			return stepOf({ ...state, pointer, ignores }, [CANCEL, START]);
		}
		case 'released': {
			const pointer = { ...state.pointer, within: union(state.pointer.within, within) };
			return stepOf({ ...state, pointer }, [CANCEL, START]);
		}
		case 'idle':
		case 'canceled': {
			return stepOf(state);
		}
	}
}

function canceled<Node, Overlay, Press>(
	state: BrnOverlayPressState<Node, Overlay, Press>,
	prevented: boolean,
): BrnOverlayPressStep<Node, Overlay, Press> {
	const inside = state.pointer.kind === 'down' && prevented ? state.pointer.inside : [];
	const ignores = brnOverlayReleaseIgnores(state.ignores, inside, { within: [], prevented });
	return stepOf({ ...state, pointer: { kind: 'canceled' }, seen: [], ignores }, [CANCEL, START]);
}

function clicked<Node, Overlay, Press>(
	state: BrnOverlayPressState<Node, Overlay, Press>,
	outside: readonly Overlay[],
): BrnOverlayPressStep<Node, Overlay, Press> {
	const within = state.pointer.kind === 'released' ? state.pointer.within : [];
	const reached = outside.filter((overlay) => !within.includes(overlay));
	const consumed = brnOverlayIgnoresConsumed(state.ignores, reached);
	return {
		state: { ...state, pointer: { kind: 'idle' }, ignores: consumed.ignores },
		commands: [],
		result: { kind: 'click', closes: consumed.closes },
	};
}

function ended<Node, Overlay, Press>(
	state: BrnOverlayPressState<Node, Overlay, Press>,
): BrnOverlayPressStep<Node, Overlay, Press> {
	const ignores = state.ignores.filter((ignore) => ignore.until === 'click');
	switch (state.pointer.kind) {
		case 'released':
		case 'canceled': {
			return stepOf({ ...state, pointer: { kind: 'idle' }, ignores });
		}
		case 'idle':
		case 'down': {
			return stepOf({ ...state, ignores });
		}
	}
}

function holdCommands<Node, Overlay>(
	before: BrnOverlayTouch<Node, Overlay>,
	after: BrnOverlayTouch<Node, Overlay>,
): readonly BrnOverlayPressCommand[] {
	return before.kind === 'watched' && after.kind !== 'watched' ? [CANCEL_HOLD] : [];
}

function touched<Node, Overlay, Press>(
	state: BrnOverlayPressState<Node, Overlay, Press>,
	event: Extract<BrnOverlayPressEvent<Node, Overlay, Press>, { type: 'touch-started' }>,
): BrnOverlayPressStep<Node, Overlay, Press> {
	const touch = brnOverlayTouchStarted(event);
	const start = touch.kind === 'watched' ? [START_HOLD] : [];
	return stepOf({ ...state, input: 'touch', touch }, [...holdCommands(state.touch, NO_TOUCH), ...start]);
}

function tapped<Node, Overlay, Press>(
	state: BrnOverlayPressState<Node, Overlay, Press>,
	outside: readonly Overlay[],
): BrnOverlayPressStep<Node, Overlay, Press> {
	const closes = brnOverlayTapped(state.touch).filter((overlay) => outside.includes(overlay));
	const touch = state.touch.kind === 'lifted' ? NO_TOUCH : state.touch;
	return { ...stepOf({ ...state, touch }), result: closes.length === 0 ? NONE : { kind: 'tap', closes } };
}

export function nextBrnOverlayPress<Node, Overlay, Press>(
	state: BrnOverlayPressState<Node, Overlay, Press>,
	event: BrnOverlayPressEvent<Node, Overlay, Press>,
): BrnOverlayPressStep<Node, Overlay, Press> {
	switch (event.type) {
		case 'pointer-down': {
			return pressed(state, event);
		}
		case 'pointer-up': {
			return released(state, event);
		}
		case 'pointer-cancel': {
			return canceled(state, event.prevented);
		}
		case 'click': {
			return clicked(state, closedOn(brnOverlayClickedOn(state, event.from), event.outside));
		}
		case 'press-end-elapsed': {
			return ended(state);
		}
		case 'overlay-registered': {
			const others = (overlay: Overlay) => overlay !== event.overlay;
			const pages = [
				...state.pages.filter((page) => others(page.overlay)),
				{ overlay: event.overlay, present: event.present },
			];
			const ignores = state.ignores.filter((ignore) => others(ignore.overlay));
			const touch = brnOverlayTouchWithout(state.touch, event.overlay);
			return stepOf({ ...state, seen: state.seen.filter(others), ignores, pages, touch });
		}
		case 'touch-started': {
			return touched(state, event);
		}
		case 'touch-moved': {
			const moved = brnOverlayTouchMoved(state.touch, event);
			const result = moved.ended === null ? NONE : ({ kind: 'dragged', start: moved.ended } as const);
			return { state: { ...state, touch: moved.touch }, commands: holdCommands(state.touch, moved.touch), result };
		}
		case 'touch-ended': {
			const lifted = brnOverlayTouchEnded(state.touch, event.remaining);
			const result = lifted.ended === null ? NONE : ({ kind: 'lifted', start: lifted.ended } as const);
			return { state: { ...state, touch: lifted.touch }, commands: holdCommands(state.touch, lifted.touch), result };
		}
		case 'touch-hold-elapsed': {
			return stepOf({ ...state, touch: brnOverlayTouchHeld(state.touch) });
		}
		case 'mouse-down': {
			return tapped(state, closedOn(event.on, event.outside));
		}
		case 'tree-emptied': {
			return stepOf(brnInitialOverlayPress(), [CANCEL, ...holdCommands(state.touch, NO_TOUCH)]);
		}
	}
}
