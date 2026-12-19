import { type BrnMs, brnMs } from '@spartan-ng/brain/core/pure';
import {
	type BrnOverlayIgnore,
	brnOverlayIgnoresConsumed,
	brnOverlayReleaseIgnores,
} from './brn-overlay-press-ignores';

export type BrnOverlayPointer<Node, Overlay, Press> =
	| { readonly kind: 'idle' }
	| {
			readonly kind: 'down';
			readonly path: readonly Node[];
			readonly inside: readonly Overlay[];
			readonly press: Press;
	  }
	| { readonly kind: 'released'; readonly path: readonly Node[]; readonly within: readonly Overlay[] }
	| { readonly kind: 'canceled' };

export interface BrnOverlayAddition<Node, Overlay> {
	readonly node: Node;
	readonly open: readonly Overlay[];
}

export interface BrnOverlayPressState<Node, Overlay, Press> {
	readonly pointer: BrnOverlayPointer<Node, Overlay, Press>;
	readonly seen: readonly Overlay[];
	readonly ignores: readonly BrnOverlayIgnore<Overlay>[];
	readonly added: readonly BrnOverlayAddition<Node, Overlay>[];
}

export type BrnOverlayPressEvent<Node, Overlay, Press> =
	| {
			readonly type: 'pointer-down';
			readonly path: readonly Node[];
			readonly button: BrnOverlayPressButton;
			readonly open: readonly Overlay[];
			readonly inside: readonly Overlay[];
			readonly press: Press;
	  }
	| { readonly type: 'pointer-up'; readonly within: readonly Overlay[]; readonly prevented: boolean }
	| { readonly type: 'pointer-cancel'; readonly prevented: boolean }
	| { readonly type: 'click'; readonly outside: readonly Overlay[] }
	| { readonly type: 'press-end-elapsed' }
	| { readonly type: 'overlay-registered'; readonly overlay: Overlay }
	| { readonly type: 'nodes-added'; readonly nodes: readonly Node[]; readonly open: readonly Overlay[] }
	| { readonly type: 'tree-emptied' };

export type BrnOverlayPressOutsideEvent = never;

export type BrnOverlayPressButton = 'primary' | 'other';

export type BrnOverlayPressTimer = 'press-end';

export type BrnOverlayPressCommand =
	| { readonly type: 'start-timer'; readonly timer: BrnOverlayPressTimer; readonly ms: BrnMs }
	| { readonly type: 'cancel-timer'; readonly timer: BrnOverlayPressTimer };

export type BrnOverlayPressResult<Overlay> =
	{ readonly kind: 'none' } | { readonly kind: 'click'; readonly closes: readonly Overlay[] };

export interface BrnOverlayPressStep<Node, Overlay, Press> {
	readonly state: BrnOverlayPressState<Node, Overlay, Press>;
	readonly commands: readonly BrnOverlayPressCommand[];
	readonly result: BrnOverlayPressResult<Overlay>;
}

const PRESS_END_MS = brnMs(0);
const CANCEL: BrnOverlayPressCommand = { type: 'cancel-timer', timer: 'press-end' };
const START: BrnOverlayPressCommand = { type: 'start-timer', timer: 'press-end', ms: PRESS_END_MS };
const NONE = { kind: 'none' } as const;

export function brnInitialOverlayPress<Node, Overlay, Press>(): BrnOverlayPressState<Node, Overlay, Press> {
	return { pointer: { kind: 'idle' }, seen: [], ignores: [], added: [] };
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

export function brnOverlayPressPath<Node, Overlay, Press>(
	state: BrnOverlayPressState<Node, Overlay, Press>,
): readonly Node[] | null {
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

function pressed<Node, Overlay, Press>(
	state: BrnOverlayPressState<Node, Overlay, Press>,
	event: Extract<BrnOverlayPressEvent<Node, Overlay, Press>, { type: 'pointer-down' }>,
): BrnOverlayPressStep<Node, Overlay, Press> {
	const ignores = state.ignores.filter((ignore) => event.inside.includes(ignore.overlay));
	if (event.button === 'other') return stepOf({ ...state, pointer: { kind: 'idle' }, ignores }, [CANCEL]);
	const pointer = { kind: 'down', path: event.path, inside: event.inside, press: event.press } as const;
	return stepOf({ ...state, pointer, seen: union(state.seen, event.open), ignores }, [CANCEL]);
}

function released<Node, Overlay, Press>(
	state: BrnOverlayPressState<Node, Overlay, Press>,
	event: Extract<BrnOverlayPressEvent<Node, Overlay, Press>, { type: 'pointer-up' }>,
): BrnOverlayPressStep<Node, Overlay, Press> {
	const within = event.within;
	switch (state.pointer.kind) {
		case 'down': {
			const ignores = brnOverlayReleaseIgnores(state.ignores, state.pointer.inside, event);
			const pointer = { kind: 'released', path: state.pointer.path, within } as const;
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
			return clicked(state, event.outside);
		}
		case 'press-end-elapsed': {
			return ended(state);
		}
		case 'overlay-registered': {
			const others = (overlay: Overlay) => overlay !== event.overlay;
			const added = state.added.map((addition) => ({ ...addition, open: addition.open.filter(others) }));
			const ignores = state.ignores.filter((ignore) => others(ignore.overlay));
			return stepOf({ ...state, seen: state.seen.filter(others), ignores, added });
		}
		case 'nodes-added': {
			const added = event.nodes.map((node) => ({ node, open: event.open }));
			return stepOf({ ...state, added: [...state.added, ...added] });
		}
		case 'tree-emptied': {
			return stepOf(brnInitialOverlayPress(), [CANCEL]);
		}
	}
}

export function brnOverlayPressCause<Node, Overlay, Press>(
	state: BrnOverlayPressState<Node, Overlay, Press>,
): Press | null {
	return state.pointer.kind === 'down' ? state.pointer.press : null;
}

export function brnOverlayAddedFor<Node, Overlay, Press>(
	state: BrnOverlayPressState<Node, Overlay, Press>,
	overlay: Overlay,
): readonly Node[] {
	return state.added.filter((addition) => addition.open.includes(overlay)).map((addition) => addition.node);
}
