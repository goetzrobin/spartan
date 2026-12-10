import type { BrnDecision } from '@spartan-ng/brain/core';

export type BrnFieldDisplayDecision = BrnDecision;

export type BrnFieldDisplayState<Member> =
	{ readonly kind: 'live'; readonly members: readonly Member[] } | { readonly kind: 'destroyed' };

export type BrnFieldDisplayEvent<Member> =
	| { readonly type: 'member-joined'; readonly member: Member }
	| { readonly type: 'member-left'; readonly member: Member }
	| { readonly type: 'display-changed' }
	| { readonly type: 'destroyed' };

export type BrnFieldDisplayOutsideEvent = never;

export type BrnFieldDisplayCommand<Member> = { readonly type: 'notify-display'; readonly members: readonly Member[] };

export interface BrnFieldDisplayResult {
	readonly decision: BrnFieldDisplayDecision;
}

export interface BrnFieldDisplayStep<Member> {
	readonly state: BrnFieldDisplayState<Member>;
	readonly commands: readonly BrnFieldDisplayCommand<Member>[];
	readonly result: BrnFieldDisplayResult;
}

const ACCEPTED: BrnFieldDisplayResult = { decision: 'accepted' };
const IGNORED: BrnFieldDisplayResult = { decision: 'ignored' };

export function brnFieldDisplayInitial<Member>(): BrnFieldDisplayState<Member> {
	return { kind: 'live', members: [] };
}

function stay<Member>(state: BrnFieldDisplayState<Member>): BrnFieldDisplayStep<Member> {
	return { state, commands: [], result: IGNORED };
}

function live<Member>(
	state: Extract<BrnFieldDisplayState<Member>, { readonly kind: 'live' }>,
	event: BrnFieldDisplayEvent<Member>,
): BrnFieldDisplayStep<Member> {
	switch (event.type) {
		case 'member-joined': {
			if (state.members.includes(event.member)) return stay(state);
			return { state: { ...state, members: [...state.members, event.member] }, commands: [], result: ACCEPTED };
		}
		case 'member-left': {
			if (!state.members.includes(event.member)) return stay(state);
			const members = state.members.filter((member) => member !== event.member);
			return { state: { ...state, members }, commands: [], result: ACCEPTED };
		}
		case 'display-changed': {
			if (state.members.length === 0) return stay(state);
			return { state, commands: [{ type: 'notify-display', members: state.members }], result: ACCEPTED };
		}
		case 'destroyed': {
			return { state: { kind: 'destroyed' }, commands: [], result: ACCEPTED };
		}
	}
}

export function nextBrnFieldDisplayState<Member>(
	state: BrnFieldDisplayState<Member>,
	event: BrnFieldDisplayEvent<Member>,
): BrnFieldDisplayStep<Member> {
	switch (state.kind) {
		case 'live': {
			return live(state, event);
		}
		case 'destroyed': {
			return stay(state);
		}
	}
}
