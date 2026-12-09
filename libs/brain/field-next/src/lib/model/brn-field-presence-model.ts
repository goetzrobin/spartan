import type { BrnTransitionPhase } from '@spartan-ng/brain/core';

export type BrnFieldPresenceDecision = 'accepted' | 'ignored';

export type BrnFieldPresencePhase = 'hidden' | 'shown' | BrnTransitionPhase;

export interface BrnFieldPresenceContext {
	readonly shown: boolean;
	readonly messages: readonly string[];
}

export interface BrnFieldPresenceShowing {
	readonly change: number;
	readonly messages: readonly string[];
}

export type BrnFieldPresenceState =
	| { readonly kind: 'detached' }
	| { readonly kind: 'hidden'; readonly change: number }
	| ({ readonly kind: 'starting' } & BrnFieldPresenceShowing)
	| ({ readonly kind: 'shown' } & BrnFieldPresenceShowing)
	| ({ readonly kind: 'ending' } & BrnFieldPresenceShowing)
	| { readonly kind: 'destroyed' };

export type BrnFieldPresenceEvent =
	| { readonly type: 'view-checked' }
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

function entering(change: number, messages: readonly string[]): BrnFieldPresenceStep {
	const next = change + 1;
	return {
		state: { kind: 'starting', change: next, messages },
		commands: [{ type: 'await-frame', change: next }],
		result: ACCEPTED,
	};
}

function checked(
	state: Exclude<BrnFieldPresenceState, { readonly kind: 'destroyed' }>,
	context: BrnFieldPresenceContext,
): BrnFieldPresenceStep {
	switch (state.kind) {
		case 'detached': {
			if (!context.shown) return { state: { kind: 'hidden', change: 0 }, commands: [], result: ACCEPTED };
			return { state: { kind: 'shown', change: 0, messages: context.messages }, commands: [], result: ACCEPTED };
		}
		case 'hidden':
		case 'ending': {
			return context.shown ? entering(state.change, context.messages) : stay(state);
		}
		case 'starting':
		case 'shown': {
			if (context.shown) {
				if (sameMessages(state.messages, context.messages)) return stay(state);
				return { state: { ...state, messages: context.messages }, commands: [], result: ACCEPTED };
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
	context: BrnFieldPresenceContext,
): BrnFieldPresenceStep {
	if (state.kind === 'destroyed') return stay(state);
	switch (event.type) {
		case 'view-checked': {
			return checked(state, context);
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

export function brnFieldPresencePhase(
	state: BrnFieldPresenceState,
	context: BrnFieldPresenceContext,
): BrnFieldPresencePhase {
	switch (state.kind) {
		case 'detached': {
			return context.shown ? 'shown' : 'hidden';
		}
		case 'destroyed': {
			return 'hidden';
		}
		case 'hidden': {
			return context.shown ? 'starting' : 'hidden';
		}
		case 'starting':
		case 'shown': {
			return context.shown ? state.kind : 'ending';
		}
		case 'ending': {
			return context.shown ? 'starting' : 'ending';
		}
	}
}

export function brnFieldPresenceMessages(
	state: BrnFieldPresenceState,
	context: BrnFieldPresenceContext,
): readonly string[] {
	if (context.shown) return context.messages;
	switch (state.kind) {
		case 'starting':
		case 'shown':
		case 'ending': {
			return state.messages;
		}
		case 'detached':
		case 'destroyed':
		case 'hidden': {
			return NO_MESSAGES;
		}
	}
}
