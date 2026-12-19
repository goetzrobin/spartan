import type { BrnMs } from '@spartan-ng/brain/core';
import type { BrnDismissReason } from './brn-popover-model';

export type BrnPopoverGroupState<Member> =
	| { readonly kind: 'empty' }
	| { readonly kind: 'held'; readonly member: Member; readonly cooldown: BrnMs; readonly leaving: Member | null }
	| { readonly kind: 'cooling'; readonly exiting: Member | null };

export type BrnPopoverGroupEvent<Member> =
	| { readonly type: 'member-opened'; readonly member: Member; readonly cooldown: BrnMs }
	| { readonly type: 'member-closed'; readonly member: Member; readonly cooldown: BrnMs }
	| { readonly type: 'member-hidden'; readonly member: Member }
	| { readonly type: 'member-left'; readonly member: Member }
	| { readonly type: 'window-elapsed' };

export type BrnPopoverGroupOutsideEvent = never;

export type BrnPopoverGroupTimer = 'cooldown';

export type BrnPopoverGroupCommand<Member> =
	| { readonly type: 'hand-over'; readonly from: Member; readonly reason: Extract<BrnDismissReason, 'sibling-open'> }
	| { readonly type: 'drop-exit'; readonly from: Member; readonly reason: Extract<BrnDismissReason, 'sibling-open'> }
	| { readonly type: 'start-timer'; readonly timer: BrnPopoverGroupTimer; readonly ms: BrnMs }
	| { readonly type: 'cancel-timer'; readonly timer: BrnPopoverGroupTimer };

export interface BrnPopoverGroupStep<Member> {
	readonly state: BrnPopoverGroupState<Member>;
	readonly commands: readonly BrnPopoverGroupCommand<Member>[];
	readonly result: null;
}

type HeldState<Member> = Extract<BrnPopoverGroupState<Member>, { kind: 'held' }>;
type CoolingState<Member> = Extract<BrnPopoverGroupState<Member>, { kind: 'cooling' }>;

export function brnPopoverGroupEmpty<Member>(): BrnPopoverGroupState<Member> {
	return { kind: 'empty' };
}

export function brnPopoverGroupHoverOpens<Member>(state: BrnPopoverGroupState<Member>, cooldown: BrnMs): boolean {
	switch (state.kind) {
		case 'held': {
			return true;
		}
		case 'cooling': {
			return cooldown > 0;
		}
		case 'empty': {
			return false;
		}
	}
}

function stepTo<Member>(
	state: BrnPopoverGroupState<Member>,
	commands: readonly BrnPopoverGroupCommand<Member>[] = [],
): BrnPopoverGroupStep<Member> {
	return { state, commands, result: null };
}

function handOver<Member>(from: Member): BrnPopoverGroupCommand<Member> {
	return { type: 'hand-over', from, reason: 'sibling-open' };
}

function dropExit<Member>(from: Member): BrnPopoverGroupCommand<Member> {
	return { type: 'drop-exit', from, reason: 'sibling-open' };
}

const CANCEL_COOLDOWN = { type: 'cancel-timer', timer: 'cooldown' } as const;

function fromEmpty<Member>(
	state: BrnPopoverGroupState<Member>,
	event: BrnPopoverGroupEvent<Member>,
): BrnPopoverGroupStep<Member> {
	switch (event.type) {
		case 'member-opened': {
			return stepTo({ kind: 'held', member: event.member, cooldown: event.cooldown, leaving: null });
		}
		case 'member-closed':
		case 'member-hidden':
		case 'member-left':
		case 'window-elapsed': {
			return stepTo(state);
		}
	}
}

function holderClosed<Member>(cooldown: BrnMs, member: Member): BrnPopoverGroupStep<Member> {
	if (cooldown === 0) return stepTo({ kind: 'empty' });
	return stepTo({ kind: 'cooling', exiting: member }, [{ type: 'start-timer', timer: 'cooldown', ms: cooldown }]);
}

function leavingClosed<Member>(state: HeldState<Member>, member: Member): BrnPopoverGroupStep<Member> {
	const held: HeldState<Member> = { ...state, leaving: null };
	return state.cooldown === 0 ? stepTo(held) : stepTo(held, [dropExit(member)]);
}

function fromHeld<Member>(state: HeldState<Member>, event: BrnPopoverGroupEvent<Member>): BrnPopoverGroupStep<Member> {
	switch (event.type) {
		case 'member-opened': {
			if (state.member === event.member) return stepTo({ ...state, cooldown: event.cooldown });
			const held: HeldState<Member> = {
				kind: 'held',
				member: event.member,
				cooldown: event.cooldown,
				leaving: state.member,
			};
			return stepTo(held, [handOver(state.member)]);
		}
		case 'member-closed': {
			if (state.member === event.member) return holderClosed(event.cooldown, event.member);
			return state.leaving === event.member ? leavingClosed(state, event.member) : stepTo(state);
		}
		case 'member-left': {
			if (state.member === event.member) return stepTo({ kind: 'empty' });
			return stepTo(state.leaving === event.member ? { ...state, leaving: null } : state);
		}
		case 'member-hidden': {
			return stepTo(state.leaving === event.member ? { ...state, leaving: null } : state);
		}
		case 'window-elapsed': {
			return stepTo(state);
		}
	}
}

function fromCooling<Member>(
	state: CoolingState<Member>,
	event: BrnPopoverGroupEvent<Member>,
): BrnPopoverGroupStep<Member> {
	switch (event.type) {
		case 'member-opened': {
			const held: HeldState<Member> = { kind: 'held', member: event.member, cooldown: event.cooldown, leaving: null };
			const exiting = state.exiting;
			if (exiting === null || exiting === event.member || event.cooldown === 0) {
				return stepTo(held, [CANCEL_COOLDOWN]);
			}
			return stepTo(held, [CANCEL_COOLDOWN, dropExit(exiting)]);
		}
		case 'member-hidden':
		case 'member-left': {
			return stepTo(state.exiting === event.member ? { kind: 'cooling', exiting: null } : state);
		}
		case 'window-elapsed': {
			return stepTo({ kind: 'empty' });
		}
		case 'member-closed': {
			return stepTo(state);
		}
	}
}

export function nextBrnPopoverGroupState<Member>(
	state: BrnPopoverGroupState<Member>,
	event: BrnPopoverGroupEvent<Member>,
): BrnPopoverGroupStep<Member> {
	switch (state.kind) {
		case 'empty': {
			return fromEmpty(state, event);
		}
		case 'held': {
			return fromHeld(state, event);
		}
		case 'cooling': {
			return fromCooling(state, event);
		}
	}
}
