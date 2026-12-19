import { type BrnDrawerPoint, brnDrawerAttribute, brnDrawerDisplacement } from './brn-drawer-gesture';
import type { BrnDrawerSwipeDirection } from './brn-drawer-model';

export type BrnDrawerTouchScroll = 'no-scroller' | 'scroller-in-control' | 'scroller-yielded';

export type BrnDrawerTouchState =
	| { readonly kind: 'unlistened' }
	| { readonly kind: 'idle' }
	| {
			readonly kind: 'pending-slop';
			readonly origin: BrnDrawerPoint;
			readonly last: BrnDrawerPoint;
			readonly scroll: Exclude<BrnDrawerTouchScroll, 'scroller-yielded'>;
	  }
	| { readonly kind: 'on-drawer-axis'; readonly last: BrnDrawerPoint; readonly scroll: BrnDrawerTouchScroll }
	| { readonly kind: 'yielded-to-scroll' };

export type BrnDrawerTouchTarget =
	| { readonly kind: 'ignored' }
	| {
			readonly kind: 'tracked';
			readonly pressesPopup: boolean;
			readonly scroller: boolean;
			readonly crossAxisTarget: boolean;
	  };

export type BrnDrawerTouchScroller =
	| { readonly kind: 'none' }
	| { readonly kind: 'not-overflowing' }
	| { readonly kind: 'overflowing'; readonly atSwipeEdge: boolean };

export interface BrnDrawerTouchMove {
	readonly point: BrnDrawerPoint;
	readonly fingers: number;
	readonly cancelable: boolean;
	readonly selectsText: boolean;
	readonly scroller: BrnDrawerTouchScroller;
}

export type BrnDrawerTouchEvent =
	| { readonly type: 'drawer-opened' }
	| { readonly type: 'drawer-closed' }
	| { readonly type: 'touch-started'; readonly point: BrnDrawerPoint; readonly target: BrnDrawerTouchTarget }
	| ({ readonly type: 'touch-moved' } & BrnDrawerTouchMove)
	| { readonly type: 'touch-ended' }
	| { readonly type: 'destroyed' };

export type BrnDrawerTouchOutsideEvent = never;

export type BrnDrawerTouchCommand = { readonly type: 'listen-touch-moves' } | { readonly type: 'unlisten-touch-moves' };

export type BrnDrawerTouchResult =
	| { readonly kind: 'none' }
	| { readonly kind: 'leave' }
	| { readonly kind: 'block'; readonly prevent: boolean }
	| { readonly kind: 'drive'; readonly prevent: boolean }
	| { readonly kind: 'press' }
	| { readonly kind: 'release' }
	| { readonly kind: 'cancel' };

export interface BrnDrawerTouchContext {
	readonly swipeDirection: BrnDrawerSwipeDirection;
	readonly nestedOpen: boolean;
}

export interface BrnDrawerTouchStep {
	readonly state: BrnDrawerTouchState;
	readonly commands: readonly BrnDrawerTouchCommand[];
	readonly result: BrnDrawerTouchResult;
}

type Listening = Exclude<BrnDrawerTouchState, { readonly kind: 'unlistened' }>;
type OnDrawerAxis = Extract<BrnDrawerTouchState, { readonly kind: 'on-drawer-axis' }>;
type PendingSlop = Extract<BrnDrawerTouchState, { readonly kind: 'pending-slop' }>;

const NONE: BrnDrawerTouchResult = { kind: 'none' };
const LEAVE: BrnDrawerTouchResult = { kind: 'leave' };

export function brnInitialDrawerTouchState(): BrnDrawerTouchState {
	return { kind: 'unlistened' };
}

function stay(state: BrnDrawerTouchState, result: BrnDrawerTouchResult): BrnDrawerTouchStep {
	return { state, commands: [], result };
}

function started(
	point: BrnDrawerPoint,
	target: BrnDrawerTouchTarget,
	context: BrnDrawerTouchContext,
): BrnDrawerTouchState {
	if (target.kind === 'ignored' || !target.pressesPopup || context.nestedOpen) return { kind: 'idle' };
	const scroll = target.scroller ? 'scroller-in-control' : 'no-scroller';
	return target.crossAxisTarget
		? { kind: 'pending-slop', origin: point, last: point, scroll }
		: { kind: 'on-drawer-axis', last: point, scroll };
}

function scrolled(state: OnDrawerAxis, move: BrnDrawerTouchMove, context: BrnDrawerTouchContext): BrnDrawerTouchStep {
	const moved: OnDrawerAxis = { ...state, last: move.point };
	if (state.scroll === 'no-scroller') return stay(moved, { kind: 'drive', prevent: move.cancelable });
	if (move.scroller.kind !== 'overflowing') return stay(moved, { kind: 'block', prevent: move.cancelable });
	const delta = brnDrawerDisplacement(context.swipeDirection, move.point.x - state.last.x, move.point.y - state.last.y);
	if (delta === 0) {
		return stay(moved, state.scroll === 'scroller-yielded' ? { kind: 'drive', prevent: false } : LEAVE);
	}
	if (state.scroll === 'scroller-yielded') return stay(moved, { kind: 'drive', prevent: move.cancelable });
	const yields = move.cancelable && delta > 0 && move.scroller.atSwipeEdge;
	return yields ? stay({ ...moved, scroll: 'scroller-yielded' }, { kind: 'drive', prevent: true }) : stay(moved, LEAVE);
}

function arbitrated(state: PendingSlop, move: BrnDrawerTouchMove, context: BrnDrawerTouchContext): BrnDrawerTouchStep {
	if (!move.cancelable) return stay({ kind: 'yielded-to-scroll' }, LEAVE);
	const x = move.point.x - state.origin.x;
	const y = move.point.y - state.origin.y;
	switch (brnDrawerAttribute(context.swipeDirection, x, y)) {
		case 'cross-axis': {
			return stay({ kind: 'yielded-to-scroll' }, LEAVE);
		}
		case 'unattributed': {
			return stay({ ...state, last: move.point }, LEAVE);
		}
		case 'drawer-axis': {
			return scrolled({ kind: 'on-drawer-axis', last: state.last, scroll: state.scroll }, move, context);
		}
	}
}

function moved(state: Listening, move: BrnDrawerTouchMove, context: BrnDrawerTouchContext): BrnDrawerTouchStep {
	switch (state.kind) {
		case 'idle':
		case 'yielded-to-scroll': {
			return stay(state, LEAVE);
		}
		case 'pending-slop':
		case 'on-drawer-axis': {
			if (move.fingers === 2 || move.selectsText || context.nestedOpen) {
				return stay({ ...state, last: move.point }, LEAVE);
			}
			return state.kind === 'pending-slop' ? arbitrated(state, move, context) : scrolled(state, move, context);
		}
	}
}

function ended(state: Listening): BrnDrawerTouchStep {
	const claimed = state.kind === 'on-drawer-axis' && state.scroll !== 'scroller-in-control';
	return stay({ kind: 'idle' }, claimed ? { kind: 'release' } : { kind: 'cancel' });
}

function listening(state: Listening, event: BrnDrawerTouchEvent, context: BrnDrawerTouchContext): BrnDrawerTouchStep {
	switch (event.type) {
		case 'drawer-opened': {
			return stay(state, NONE);
		}
		case 'drawer-closed':
		case 'destroyed': {
			return { state: { kind: 'unlistened' }, commands: [{ type: 'unlisten-touch-moves' }], result: NONE };
		}
		case 'touch-started': {
			const next = started(event.point, event.target, context);
			return stay(next, next.kind === 'idle' ? NONE : { kind: 'press' });
		}
		case 'touch-moved': {
			return moved(state, event, context);
		}
		case 'touch-ended': {
			return ended(state);
		}
	}
}

function unlistened(state: BrnDrawerTouchState, event: BrnDrawerTouchEvent): BrnDrawerTouchStep {
	switch (event.type) {
		case 'drawer-opened': {
			return { state: { kind: 'idle' }, commands: [{ type: 'listen-touch-moves' }], result: NONE };
		}
		case 'touch-ended': {
			return stay(state, { kind: 'cancel' });
		}
		case 'drawer-closed':
		case 'destroyed':
		case 'touch-started':
		case 'touch-moved': {
			return stay(state, NONE);
		}
	}
}

export function nextBrnDrawerTouchState(
	state: BrnDrawerTouchState,
	event: BrnDrawerTouchEvent,
	context: BrnDrawerTouchContext,
): BrnDrawerTouchStep {
	switch (state.kind) {
		case 'unlistened': {
			return unlistened(state, event);
		}
		case 'idle':
		case 'pending-slop':
		case 'on-drawer-axis':
		case 'yielded-to-scroll': {
			return listening(state, event, context);
		}
	}
}
