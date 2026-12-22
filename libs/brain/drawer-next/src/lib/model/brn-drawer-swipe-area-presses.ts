import { BRN_DRAWER_NO_OFFSET, brnDrawerStartTrack } from './brn-drawer-gesture';
import { brnDrawerPointOf } from './brn-drawer-step-helpers';
import type {
	BrnDrawerSwipeAreaCommand,
	BrnDrawerSwipeAreaEvent,
	BrnDrawerSwipeAreaHeld,
	BrnDrawerSwipeAreaPress,
	BrnDrawerSwipeAreaShown,
	BrnDrawerSwipeAreaState,
	BrnDrawerSwipeAreaStep,
} from './brn-drawer-swipe-area';

export type BrnDrawerSwipeAreaSwiping = Extract<BrnDrawerSwipeAreaState, { readonly kind: 'swiping' }>;
type Pressed = Extract<BrnDrawerSwipeAreaEvent, { readonly type: 'area-pressed' }>;

export function brnDrawerSwipeAreaSwipeFrom(press: BrnDrawerSwipeAreaPress): BrnDrawerSwipeAreaSwiping {
	return {
		...press,
		kind: 'swiping',
		track: brnDrawerStartTrack({ offset: BRN_DRAWER_NO_OFFSET, time: press.startTime }),
		phase: 'unlocked',
		shown: { kind: 'none' },
		closed: { kind: 'unresolved' },
	};
}

function captured({ source, trigger }: BrnDrawerSwipeAreaPress): readonly BrnDrawerSwipeAreaCommand[] {
	return source.kind === 'pointer' ? [{ type: 'capture-pointer', trigger, pointerId: source.pointerId }] : [];
}

export function brnDrawerSwipeAreaStartCommands(state: BrnDrawerSwipeAreaHeld): readonly BrnDrawerSwipeAreaCommand[] {
	return state.kind === 'swiping' ? [{ type: 'guard-swipe-started', area: state.area }, ...captured(state)] : [];
}

function held(event: Pressed): BrnDrawerSwipeAreaHeld {
	const press: BrnDrawerSwipeAreaPress = {
		area: event.area,
		trigger: event.trigger,
		source: event.source,
		input: event.input,
		direction: event.direction,
		origin: brnDrawerPointOf(event.pointer),
		startTime: event.pointer.time,
		offset: BRN_DRAWER_NO_OFFSET,
	};
	const ready: BrnDrawerSwipeAreaHeld = event.overControl
		? { ...press, kind: 'awaiting-clear-point' }
		: brnDrawerSwipeAreaSwipeFrom(press);
	switch (event.scroller.kind) {
		case 'not-observed': {
			return ready;
		}
		case 'observed': {
			const { overflowing, crossAxisTarget } = event.scroller;
			if (crossAxisTarget) return { ...press, kind: 'awaiting-axis', overScroller: overflowing };
			return overflowing ? { ...press, kind: 'awaiting-scroll-edge' } : ready;
		}
	}
}

function shownBy(state: BrnDrawerSwipeAreaSwiping): BrnDrawerSwipeAreaShown {
	return state.phase === 'unlocked' ? state.shown : { kind: 'kept', offset: state.offset };
}

export function brnDrawerSwipeAreaPressed(state: BrnDrawerSwipeAreaState, event: Pressed): BrnDrawerSwipeAreaStep {
	const next = held(event);
	if (state.kind !== 'swiping') return { state: next, commands: brnDrawerSwipeAreaStartCommands(next) };
	if (state.area !== event.area || next.kind !== 'swiping') return { state, commands: [] };
	return { state: { ...next, closed: state.closed, shown: shownBy(state) }, commands: captured(next) };
}
