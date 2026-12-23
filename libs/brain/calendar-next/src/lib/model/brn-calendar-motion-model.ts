import type { BrnDecision } from '@spartan-ng/brain/core/pure';
import type { BrnCalendarState } from './brn-calendar-model';

export type BrnCalendarMotionDirection = 'after' | 'before';

export type BrnCalendarMotionState =
	{ readonly kind: 'still' } | { readonly kind: 'sliding'; readonly direction: BrnCalendarMotionDirection };

export type BrnCalendarMotionEvent =
	| { readonly type: 'month-replaced'; readonly direction: BrnCalendarMotionDirection }
	| { readonly type: 'no-motion-left' };

export type BrnCalendarMotionOutsideEvent = never;

export interface BrnCalendarMotionContext {
	readonly animate: boolean;
	readonly calm: boolean;
}

export type BrnCalendarMotionCommand =
	| { readonly type: 'show-exiting-month'; readonly direction: BrnCalendarMotionDirection }
	| { readonly type: 'remove-exiting-month' };

export interface BrnCalendarMotionStep {
	readonly state: BrnCalendarMotionState;
	readonly commands: readonly BrnCalendarMotionCommand[];
	readonly result: BrnDecision;
}

export type BrnCalendarMotionMark = 'enter-after' | 'enter-before' | 'exit-after' | 'exit-before';

export const BRN_CALENDAR_STILL: BrnCalendarMotionState = { kind: 'still' };

function ended(state: BrnCalendarMotionState): BrnCalendarMotionStep {
	switch (state.kind) {
		case 'still': {
			return { state, commands: [], result: 'ignored' };
		}
		case 'sliding': {
			return { state: BRN_CALENDAR_STILL, commands: [{ type: 'remove-exiting-month' }], result: 'accepted' };
		}
	}
}

function replaced(
	state: BrnCalendarMotionState,
	direction: BrnCalendarMotionDirection,
	context: BrnCalendarMotionContext,
): BrnCalendarMotionStep {
	switch (state.kind) {
		case 'still': {
			return context.animate && context.calm
				? {
						state: { kind: 'sliding', direction },
						commands: [{ type: 'show-exiting-month', direction }],
						result: 'accepted',
					}
				: { state, commands: [], result: 'ignored' };
		}
		case 'sliding': {
			return { state, commands: [], result: 'ignored' };
		}
	}
}

export function nextBrnCalendarMotion(
	state: BrnCalendarMotionState,
	event: BrnCalendarMotionEvent,
	context: BrnCalendarMotionContext,
): BrnCalendarMotionStep {
	switch (event.type) {
		case 'month-replaced': {
			return replaced(state, event.direction, context);
		}
		case 'no-motion-left': {
			return ended(state);
		}
	}
}

export function brnCalendarEnterMark(state: BrnCalendarMotionState): BrnCalendarMotionMark | null {
	switch (state.kind) {
		case 'still': {
			return null;
		}
		case 'sliding': {
			return state.direction === 'after' ? 'enter-after' : 'enter-before';
		}
	}
}

export function brnCalendarExitMark(direction: BrnCalendarMotionDirection): BrnCalendarMotionMark {
	return direction === 'after' ? 'exit-before' : 'exit-after';
}

export function brnCalendarCalm<D>(state: BrnCalendarState<D>, controlled: boolean): boolean {
	switch (state.kind) {
		case 'pristine': {
			return controlled;
		}
		case 'resting':
		case 'resting-asking': {
			return true;
		}
		case 'active':
		case 'active-asking':
		case 'arriving':
		case 'arriving-asking':
		case 'beyond':
		case 'beyond-asking':
		case 'moving':
		case 'moving-asking':
		case 'months':
		case 'years':
		case 'months-moving':
		case 'years-moving': {
			return false;
		}
	}
}
