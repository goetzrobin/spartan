import type { BrnMs } from '@spartan-ng/brain/core';
import type { BrnContextMenuOpening } from './brn-context-menu-guard';
import { type BrnTouchPoint, brnLongPressMoved } from './brn-long-press';

export const BRN_KEY_ECHO_MS = 500;
/** How long a right click must be held before a release outside the menu closes it (Base UI LONG_PRESS_DELAY). */
export const BRN_RELEASE_CANCEL_MS = 500;
export const BRN_RELEASE_SLOP_PX = 1;
export const BRN_TOUCH_ANCHOR_PX = 10;

export type BrnContextMenuSource = 'pointer' | 'keyboard' | 'menu';

export type BrnReleaseTarget = 'item' | 'submenu-trigger' | 'menu' | 'outside';

export type BrnContextMenuGesture =
	| { readonly kind: 'idle' }
	| { readonly kind: 'key-opened'; readonly at: number }
	| { readonly kind: 'touch-pending'; readonly point: BrnTouchPoint; readonly at: number }
	| { readonly kind: 'right-pressed'; readonly point: BrnTouchPoint; readonly at: number };

export type BrnContextMenuGestureEvent =
	| {
			readonly type: 'context-menu';
			readonly point: BrnTouchPoint;
			readonly at: number;
			readonly source: BrnContextMenuSource;
	  }
	| { readonly type: 'menu-key'; readonly at: number }
	| { readonly type: 'touch-start'; readonly point: BrnTouchPoint; readonly at: number; readonly touches: number }
	| { readonly type: 'touch-move'; readonly point: BrnTouchPoint; readonly touches: number }
	| { readonly type: 'touch-end' }
	| { readonly type: 'long-press-elapsed'; readonly at: number }
	| {
			readonly type: 'mouse-up';
			readonly point: BrnTouchPoint;
			readonly at: number;
			readonly button: number;
			readonly over: BrnReleaseTarget;
	  }
	| { readonly type: 'destroyed' };

export type BrnContextMenuGestureCommand =
	| {
			readonly type: 'open-at-point';
			readonly point: BrnTouchPoint;
			readonly size: number;
			readonly by: Exclude<BrnContextMenuOpening, 'keyboard'>;
	  }
	| { readonly type: 'open-at-target' }
	| { readonly type: 'start-long-press'; readonly at: number; readonly ms: BrnMs }
	| { readonly type: 'activate-item' }
	| { readonly type: 'report-release'; readonly place: 'inside' | 'outside' };

export interface BrnContextMenuGestureContext {
	readonly disabled: boolean;
	readonly mac: boolean;
	readonly open: boolean;
	readonly longPress: BrnMs;
}

export interface BrnContextMenuGestureStep {
	readonly state: BrnContextMenuGesture;
	readonly commands: readonly BrnContextMenuGestureCommand[];
}

export const BRN_CONTEXT_MENU_IDLE: BrnContextMenuGesture = { kind: 'idle' };

function stay(state: BrnContextMenuGesture): BrnContextMenuGestureStep {
	return { state, commands: [] };
}

function idle(commands: readonly BrnContextMenuGestureCommand[] = []): BrnContextMenuGestureStep {
	return { state: BRN_CONTEXT_MENU_IDLE, commands };
}

function echoOfKey(state: BrnContextMenuGesture, at: number): boolean {
	return state.kind === 'key-opened' && at - state.at < BRN_KEY_ECHO_MS;
}

function contextMenu(
	state: BrnContextMenuGesture,
	event: Extract<BrnContextMenuGestureEvent, { type: 'context-menu' }>,
	context: BrnContextMenuGestureContext,
): BrnContextMenuGestureStep {
	if (context.disabled || echoOfKey(state, event.at)) return stay(state);
	switch (event.source) {
		case 'keyboard': {
			return idle([{ type: 'open-at-target' }]);
		}
		case 'pointer': {
			return {
				state: { kind: 'right-pressed', point: event.point, at: event.at },
				commands: [{ type: 'open-at-point', point: event.point, size: 0, by: 'right-click' }],
			};
		}
		case 'menu': {
			return stay(state);
		}
	}
}

function touchStart(
	event: Extract<BrnContextMenuGestureEvent, { type: 'touch-start' }>,
	context: BrnContextMenuGestureContext,
): BrnContextMenuGestureStep {
	if (context.disabled || event.touches !== 1) return idle();
	return {
		state: { kind: 'touch-pending', point: event.point, at: event.at },
		commands: [{ type: 'start-long-press', at: event.at, ms: context.longPress }],
	};
}

function touchMove(
	state: BrnContextMenuGesture,
	event: Extract<BrnContextMenuGestureEvent, { type: 'touch-move' }>,
): BrnContextMenuGestureStep {
	if (state.kind !== 'touch-pending') return stay(state);
	if (event.touches !== 1 || brnLongPressMoved(state.point, event.point)) return idle();
	return stay(state);
}

function longPressElapsed(state: BrnContextMenuGesture, at: number): BrnContextMenuGestureStep {
	if (state.kind !== 'touch-pending' || state.at !== at) return stay(state);
	return idle([{ type: 'open-at-point', point: state.point, size: BRN_TOUCH_ANCHOR_PX, by: 'long-press' }]);
}

const INSIDE: BrnContextMenuGestureCommand = { type: 'report-release', place: 'inside' };

function leftOrigin(origin: BrnTouchPoint, point: BrnTouchPoint): boolean {
	return Math.abs(point.x - origin.x) > BRN_RELEASE_SLOP_PX || Math.abs(point.y - origin.y) > BRN_RELEASE_SLOP_PX;
}

function mouseUp(
	state: BrnContextMenuGesture,
	event: Extract<BrnContextMenuGestureEvent, { type: 'mouse-up' }>,
	context: BrnContextMenuGestureContext,
): BrnContextMenuGestureStep {
	if (state.kind !== 'right-pressed') return stay(state);
	if (!context.open) return idle();
	switch (event.over) {
		case 'item': {
			const selects = context.mac && event.button === 2 && leftOrigin(state.point, event.point);
			return idle([...(selects ? [{ type: 'activate-item' } as const] : []), INSIDE]);
		}
		case 'submenu-trigger':
		case 'menu': {
			return idle([INSIDE]);
		}
		case 'outside': {
			return idle([{ type: 'report-release', place: 'outside' }]);
		}
	}
}

export function nextBrnContextMenuGesture(
	state: BrnContextMenuGesture,
	event: BrnContextMenuGestureEvent,
	context: BrnContextMenuGestureContext,
): BrnContextMenuGestureStep {
	switch (event.type) {
		case 'context-menu': {
			return contextMenu(state, event, context);
		}
		case 'menu-key': {
			if (context.disabled) return stay(state);
			return { state: { kind: 'key-opened', at: event.at }, commands: [{ type: 'open-at-target' }] };
		}
		case 'touch-start': {
			return touchStart(event, context);
		}
		case 'touch-move': {
			return touchMove(state, event);
		}
		case 'touch-end': {
			return state.kind === 'touch-pending' ? idle() : stay(state);
		}
		case 'long-press-elapsed': {
			return longPressElapsed(state, event.at);
		}
		case 'mouse-up': {
			return mouseUp(state, event, context);
		}
		case 'destroyed': {
			return idle();
		}
	}
}

export function brnIsMacPlatform(platform: string): boolean {
	return /^mac/i.test(platform);
}
