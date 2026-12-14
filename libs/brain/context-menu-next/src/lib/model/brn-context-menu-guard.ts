import type { BrnMs } from '@spartan-ng/brain/core';

export const BRN_OUTSIDE_PRESS_GUARD_MS = 500;

export type BrnContextMenuOpening = 'right-click' | 'long-press' | 'keyboard';

export type BrnOutsidePressGuard =
	{ readonly kind: 'off'; readonly opens: number } | { readonly kind: 'on'; readonly opens: number };

export type BrnOutsidePressGuardEvent =
	| { readonly type: 'opened'; readonly by: BrnContextMenuOpening }
	| { readonly type: 'guard-elapsed'; readonly opens: number };

export type BrnOutsidePressGuardOutsideEvent = Extract<BrnOutsidePressGuardEvent, { type: 'opened' }>;

export interface BrnOutsidePressGuardCommand {
	readonly type: 'start-timer';
	readonly opens: number;
	readonly ms: BrnMs;
}

export interface BrnOutsidePressGuardStep {
	readonly state: BrnOutsidePressGuard;
	readonly commands: readonly BrnOutsidePressGuardCommand[];
}

export const BRN_OUTSIDE_PRESS_UNGUARDED: BrnOutsidePressGuard = { kind: 'off', opens: 0 };

function opened(state: BrnOutsidePressGuard, by: BrnContextMenuOpening, ms: BrnMs): BrnOutsidePressGuardStep {
	const opens = state.opens + 1;
	switch (by) {
		case 'long-press': {
			return { state: { kind: 'on', opens }, commands: [{ type: 'start-timer', opens, ms }] };
		}
		case 'right-click':
		case 'keyboard': {
			return { state: { kind: 'off', opens }, commands: [] };
		}
	}
}

function elapsed(state: BrnOutsidePressGuard, opens: number): BrnOutsidePressGuardStep {
	switch (state.kind) {
		case 'off': {
			return { state, commands: [] };
		}
		case 'on': {
			return { state: state.opens === opens ? { kind: 'off', opens } : state, commands: [] };
		}
	}
}

export function nextBrnOutsidePressGuard(
	state: BrnOutsidePressGuard,
	event: BrnOutsidePressGuardEvent,
	ms: BrnMs,
): BrnOutsidePressGuardStep {
	switch (event.type) {
		case 'opened': {
			return opened(state, event.by, ms);
		}
		case 'guard-elapsed': {
			return elapsed(state, event.opens);
		}
	}
}

export function brnClosesOnOutsidePress(state: BrnOutsidePressGuard): boolean {
	return state.kind === 'off';
}
