export type BrnFieldWatchersDecision = 'accepted' | 'ignored';

export type BrnFieldWatchersState<Member> =
	| {
			readonly kind: 'live';
			readonly own: boolean;
			readonly inherited: boolean;
			readonly members: readonly Member[];
	  }
	| { readonly kind: 'destroyed' };

export type BrnFieldWatchersEvent<Member> =
	| { readonly type: 'member-joined'; readonly member: Member }
	| { readonly type: 'member-left'; readonly member: Member }
	| { readonly type: 'own-changed'; readonly disabled: boolean }
	| { readonly type: 'inherited-changed'; readonly disabled: boolean }
	| { readonly type: 'pinged' }
	| { readonly type: 'destroyed' };

export type BrnFieldWatchersOutsideEvent = never;

export type BrnFieldWatchersCommand<Member> = {
	readonly type: 'notify';
	readonly members: readonly Member[];
	readonly disabled: boolean;
};

export interface BrnFieldWatchersResult {
	readonly decision: BrnFieldWatchersDecision;
}

export interface BrnFieldWatchersStep<Member> {
	readonly state: BrnFieldWatchersState<Member>;
	readonly commands: readonly BrnFieldWatchersCommand<Member>[];
	readonly result: BrnFieldWatchersResult;
}

type Live<Member> = Extract<BrnFieldWatchersState<Member>, { readonly kind: 'live' }>;

const ACCEPTED: BrnFieldWatchersResult = { decision: 'accepted' };
const IGNORED: BrnFieldWatchersResult = { decision: 'ignored' };

export function brnFieldWatchersInitial<Member>(): BrnFieldWatchersState<Member> {
	return { kind: 'live', own: false, inherited: false, members: [] };
}

export function brnFieldWatchersDisabled<Member>(state: BrnFieldWatchersState<Member>): boolean {
	switch (state.kind) {
		case 'live': {
			return state.own || state.inherited;
		}
		case 'destroyed': {
			return false;
		}
	}
}

function stay<Member>(state: BrnFieldWatchersState<Member>): BrnFieldWatchersStep<Member> {
	return { state, commands: [], result: IGNORED };
}

function notified<Member>(state: Live<Member>, members: readonly Member[]): BrnFieldWatchersStep<Member> {
	const commands: readonly BrnFieldWatchersCommand<Member>[] =
		members.length === 0 ? [] : [{ type: 'notify', members, disabled: brnFieldWatchersDisabled(state) }];
	return { state, commands, result: ACCEPTED };
}

function settled<Member>(state: Live<Member>, next: Live<Member>): BrnFieldWatchersStep<Member> {
	if (brnFieldWatchersDisabled(state) === brnFieldWatchersDisabled(next)) {
		return { state: next, commands: [], result: ACCEPTED };
	}
	return notified(next, next.members);
}

function live<Member>(state: Live<Member>, event: BrnFieldWatchersEvent<Member>): BrnFieldWatchersStep<Member> {
	switch (event.type) {
		case 'member-joined': {
			if (state.members.includes(event.member)) return stay(state);
			return notified({ ...state, members: [...state.members, event.member] }, [event.member]);
		}
		case 'member-left': {
			if (!state.members.includes(event.member)) return stay(state);
			const members = state.members.filter((member) => member !== event.member);
			return { state: { ...state, members }, commands: [], result: ACCEPTED };
		}
		case 'own-changed': {
			return state.own === event.disabled ? stay(state) : settled(state, { ...state, own: event.disabled });
		}
		case 'inherited-changed': {
			if (state.inherited === event.disabled) return stay(state);
			return settled(state, { ...state, inherited: event.disabled });
		}
		case 'pinged': {
			return state.members.length === 0 ? stay(state) : notified(state, state.members);
		}
		case 'destroyed': {
			return { state: { kind: 'destroyed' }, commands: [], result: ACCEPTED };
		}
	}
}

export function nextBrnFieldWatchersState<Member>(
	state: BrnFieldWatchersState<Member>,
	event: BrnFieldWatchersEvent<Member>,
): BrnFieldWatchersStep<Member> {
	switch (state.kind) {
		case 'live': {
			return live(state, event);
		}
		case 'destroyed': {
			return stay(state);
		}
	}
}
