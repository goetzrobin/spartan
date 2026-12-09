import type { BrnTransitionPhase } from '@spartan-ng/brain/core';

export type BrnFieldPresenceDecision = 'accepted' | 'ignored';

export type BrnFieldPresencePhase = 'hidden' | 'shown' | BrnTransitionPhase;

export interface BrnFieldPresenceLive {
	readonly change: number;
	readonly messages: readonly string[];
}

export type BrnFieldPresenceState =
	| { readonly kind: 'detached' }
	| { readonly kind: 'hidden'; readonly change: number }
	| ({ readonly kind: 'starting' } & BrnFieldPresenceLive)
	| ({ readonly kind: 'shown' } & BrnFieldPresenceLive)
	| ({ readonly kind: 'ending' } & BrnFieldPresenceLive)
	| { readonly kind: 'destroyed' };

export type BrnFieldPresenceEvent =
	| { readonly type: 'display-changed'; readonly shown: boolean; readonly messages: readonly string[] }
	| { readonly type: 'frame-passed'; readonly change: number }
	| { readonly type: 'animations-finished'; readonly change: number }
	| { readonly type: 'destroyed' };

export type BrnFieldPresenceOutsideEvent = never;

export type BrnFieldPresenceCommand =
	| { readonly type: 'await-frame'; readonly change: number }
	| { readonly type: 'await-animations'; readonly change: number };

export interface BrnFieldPresenceResult {
	readonly decision: BrnFieldPresenceDecision;
}

export interface BrnFieldPresenceStep {
	readonly state: BrnFieldPresenceState;
	readonly commands: readonly BrnFieldPresenceCommand[];
	readonly result: BrnFieldPresenceResult;
}

export const BRN_FIELD_PRESENCE_INITIAL: BrnFieldPresenceState = { kind: 'detached' };

const ACCEPTED: BrnFieldPresenceResult = { decision: 'accepted' };
const IGNORED: BrnFieldPresenceResult = { decision: 'ignored' };
const NO_MESSAGES: readonly string[] = [];

function stay(state: BrnFieldPresenceState): BrnFieldPresenceStep {
	return { state, commands: [], result: IGNORED };
}

function sameMessages(a: readonly string[], b: readonly string[]): boolean {
	return a.length === b.length && a.every((message, index) => message === b[index]);
}

function changed(
	state: Exclude<BrnFieldPresenceState, { readonly kind: 'destroyed' }>,
	shown: boolean,
	messages: readonly string[],
): BrnFieldPresenceStep {
	switch (state.kind) {
		case 'detached': {
			if (shown) return { state: { kind: 'shown', change: 0, messages }, commands: [], result: ACCEPTED };
			return { state: { kind: 'hidden', change: 0 }, commands: [], result: ACCEPTED };
		}
		case 'hidden':
		case 'ending': {
			if (!shown) return stay(state);
			const change = state.change + 1;
			return {
				state: { kind: 'starting', change, messages },
				commands: [{ type: 'await-frame', change }],
				result: ACCEPTED,
			};
		}
		case 'starting':
		case 'shown': {
			if (shown) {
				if (sameMessages(state.messages, messages)) return stay(state);
				return { state: { ...state, messages }, commands: [], result: ACCEPTED };
			}
			const change = state.change + 1;
			return {
				state: { kind: 'ending', change, messages: state.messages },
				commands: [{ type: 'await-animations', change }],
				result: ACCEPTED,
			};
		}
	}
}

export function nextBrnFieldPresenceState(
	state: BrnFieldPresenceState,
	event: BrnFieldPresenceEvent,
): BrnFieldPresenceStep {
	if (state.kind === 'destroyed') return stay(state);
	switch (event.type) {
		case 'display-changed': {
			return changed(state, event.shown, event.messages);
		}
		case 'frame-passed': {
			if (state.kind !== 'starting' || state.change !== event.change) return stay(state);
			return { state: { ...state, kind: 'shown' }, commands: [], result: ACCEPTED };
		}
		case 'animations-finished': {
			if (state.kind !== 'ending' || state.change !== event.change) return stay(state);
			return { state: { kind: 'hidden', change: state.change }, commands: [], result: ACCEPTED };
		}
		case 'destroyed': {
			return { state: { kind: 'destroyed' }, commands: [], result: ACCEPTED };
		}
	}
}

export function brnFieldPresencePhase(state: BrnFieldPresenceState): BrnFieldPresencePhase {
	switch (state.kind) {
		case 'detached':
		case 'destroyed':
		case 'hidden': {
			return 'hidden';
		}
		case 'starting':
		case 'shown':
		case 'ending': {
			return state.kind;
		}
	}
}

export function brnFieldPresenceBehind(
	state: BrnFieldPresenceState,
	shown: boolean,
	messages: readonly string[],
): boolean {
	switch (state.kind) {
		case 'detached': {
			return true;
		}
		case 'destroyed': {
			return false;
		}
		case 'hidden':
		case 'ending': {
			return shown;
		}
		case 'starting':
		case 'shown': {
			return !shown || !sameMessages(state.messages, messages);
		}
	}
}

export function brnFieldPresenceMessages(state: BrnFieldPresenceState): readonly string[] {
	switch (state.kind) {
		case 'detached':
		case 'destroyed':
		case 'hidden': {
			return NO_MESSAGES;
		}
		case 'starting':
		case 'shown':
		case 'ending': {
			return state.messages;
		}
	}
}
