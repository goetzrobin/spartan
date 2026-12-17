import type { BrnMs } from '@spartan-ng/brain/core';

export const BRN_OUTSIDE_PRESS_GUARD_MS = 500;

export type BrnContextMenuOpening = 'right-click' | 'long-press' | 'keyboard';

export type BrnOpenGesture = BrnContextMenuOpening | 'none';

export type BrnGuardWindow = 'running' | 'passed';

export type BrnOutsidePressGuard =
	| { readonly kind: 'closed'; readonly gesture: BrnOpenGesture; readonly opens: number }
	| {
			readonly kind: 'open';
			readonly gesture: BrnOpenGesture;
			readonly window: BrnGuardWindow;
			readonly opens: number;
	  };

export interface BrnContextMenuEvent {
	readonly type: 'open-gesture';
	readonly by: BrnContextMenuOpening;
}

export type BrnContextMenuOutsideEvent = never;

export type BrnOutsidePressGuardEvent =
	| BrnContextMenuEvent
	| { readonly type: 'popup-opened' }
	| { readonly type: 'popup-closed' }
	| { readonly type: 'window-elapsed'; readonly opens: number };

export type BrnOutsidePressGuardOutsideEvent = never;

export interface BrnOutsidePressGuardCommand {
	readonly type: 'start-timer';
	readonly opens: number;
	readonly ms: BrnMs;
}

export interface BrnOutsidePressGuardStep {
	readonly state: BrnOutsidePressGuard;
	readonly commands: readonly BrnOutsidePressGuardCommand[];
}

export const BRN_OUTSIDE_PRESS_GUARD_START: BrnOutsidePressGuard = { kind: 'closed', gesture: 'none', opens: 0 };

const same = (state: BrnOutsidePressGuard): BrnOutsidePressGuardStep => ({ state, commands: [] });

function fromClosed(
	state: Extract<BrnOutsidePressGuard, { kind: 'closed' }>,
	event: BrnOutsidePressGuardEvent,
	ms: BrnMs,
): BrnOutsidePressGuardStep {
	switch (event.type) {
		case 'open-gesture': {
			return same({ ...state, gesture: event.by });
		}
		case 'popup-opened': {
			const opens = state.opens + 1;
			return {
				state: { kind: 'open', gesture: state.gesture, window: 'running', opens },
				commands: [{ type: 'start-timer', opens, ms }],
			};
		}
		case 'popup-closed':
		case 'window-elapsed': {
			return same(state);
		}
	}
}

function fromOpen(
	state: Extract<BrnOutsidePressGuard, { kind: 'open' }>,
	event: BrnOutsidePressGuardEvent,
): BrnOutsidePressGuardStep {
	switch (event.type) {
		case 'open-gesture': {
			return same({ ...state, gesture: event.by });
		}
		case 'popup-opened': {
			return same(state);
		}
		case 'popup-closed': {
			return same({ kind: 'closed', gesture: 'none', opens: state.opens });
		}
		case 'window-elapsed': {
			return same(event.opens === state.opens ? { ...state, window: 'passed' } : state);
		}
	}
}

export function nextBrnOutsidePressGuard(
	state: BrnOutsidePressGuard,
	event: BrnOutsidePressGuardEvent,
	ms: BrnMs,
): BrnOutsidePressGuardStep {
	switch (state.kind) {
		case 'closed': {
			return fromClosed(state, event, ms);
		}
		case 'open': {
			return fromOpen(state, event);
		}
	}
}

function fromContextMenuEvent(gesture: BrnOpenGesture): boolean {
	switch (gesture) {
		case 'right-click':
		case 'keyboard': {
			return true;
		}
		case 'long-press':
		case 'none': {
			return false;
		}
	}
}

export function brnClosesOnOutsidePress(state: BrnOutsidePressGuard): boolean {
	switch (state.kind) {
		case 'closed': {
			return true;
		}
		case 'open': {
			return fromContextMenuEvent(state.gesture) || state.window === 'passed';
		}
	}
}
