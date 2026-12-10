import type { BrnDecision } from '@spartan-ng/brain/core';

export type BrnFieldBindersDecision = BrnDecision;

export interface BrnFieldBinderSource {
	readonly source: string;
}

export type BrnFieldBindersState<Member> =
	{ readonly kind: 'live'; readonly members: readonly Member[] } | { readonly kind: 'destroyed' };

export type BrnFieldBindersEvent<Member, Control> =
	| { readonly type: 'member-joined'; readonly member: Member }
	| { readonly type: 'member-left'; readonly member: Member }
	| { readonly type: 'bind-requested'; readonly source: string; readonly control: Control | null }
	| { readonly type: 'claims-offered'; readonly except: string }
	| { readonly type: 'destroyed' };

export type BrnFieldBindersOutsideEvent = never;

export type BrnFieldBindersCommand<Member, Control> =
	| { readonly type: 'bind-member'; readonly member: Member; readonly control: Control | null }
	| { readonly type: 'offer-claim'; readonly members: readonly Member[] };

export interface BrnFieldBindersResult {
	readonly decision: BrnFieldBindersDecision;
}

export interface BrnFieldBindersStep<Member, Control> {
	readonly state: BrnFieldBindersState<Member>;
	readonly commands: readonly BrnFieldBindersCommand<Member, Control>[];
	readonly result: BrnFieldBindersResult;
}

const ACCEPTED: BrnFieldBindersResult = { decision: 'accepted' };
const IGNORED: BrnFieldBindersResult = { decision: 'ignored' };

export function brnFieldBindersInitial<Member>(): BrnFieldBindersState<Member> {
	return { kind: 'live', members: [] };
}

function stay<Member, Control>(state: BrnFieldBindersState<Member>): BrnFieldBindersStep<Member, Control> {
	return { state, commands: [], result: IGNORED };
}

function live<Member extends BrnFieldBinderSource, Control>(
	state: Extract<BrnFieldBindersState<Member>, { readonly kind: 'live' }>,
	event: BrnFieldBindersEvent<Member, Control>,
): BrnFieldBindersStep<Member, Control> {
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
		case 'bind-requested': {
			const bound = state.members.filter((member) => member.source === event.source);
			if (bound.length === 0) return stay(state);
			const commands = bound.map((member) => ({ type: 'bind-member' as const, member, control: event.control }));
			return { state, commands, result: ACCEPTED };
		}
		case 'claims-offered': {
			const members = state.members.filter((member) => member.source !== event.except);
			if (members.length === 0) return stay(state);
			return { state, commands: [{ type: 'offer-claim', members }], result: ACCEPTED };
		}
		case 'destroyed': {
			return { state: { kind: 'destroyed' }, commands: [], result: ACCEPTED };
		}
	}
}

export function nextBrnFieldBindersState<Member extends BrnFieldBinderSource, Control>(
	state: BrnFieldBindersState<Member>,
	event: BrnFieldBindersEvent<Member, Control>,
): BrnFieldBindersStep<Member, Control> {
	switch (state.kind) {
		case 'live': {
			return live(state, event);
		}
		case 'destroyed': {
			return stay(state);
		}
	}
}
