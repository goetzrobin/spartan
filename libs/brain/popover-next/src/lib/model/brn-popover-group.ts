import type { BrnDismissReason } from './brn-popover-model';

export type BrnPopoverGroupState<Member> =
	{ readonly kind: 'empty' } | { readonly kind: 'held'; readonly member: Member };

export type BrnPopoverGroupEvent<Member> =
	| { readonly type: 'member-opened'; readonly member: Member }
	| { readonly type: 'member-closed'; readonly member: Member }
	| { readonly type: 'member-left'; readonly member: Member };

export type BrnPopoverGroupOutsideEvent = never;

export interface BrnPopoverGroupCommand<Member> {
	readonly type: 'hand-over';
	readonly from: Member;
	readonly reason: Extract<BrnDismissReason, 'sibling-open'>;
}

export interface BrnPopoverGroupStep<Member> {
	readonly state: BrnPopoverGroupState<Member>;
	readonly commands: readonly BrnPopoverGroupCommand<Member>[];
	readonly result: null;
}

export function brnPopoverGroupEmpty<Member>(): BrnPopoverGroupState<Member> {
	return { kind: 'empty' };
}

function stepTo<Member>(
	state: BrnPopoverGroupState<Member>,
	commands: readonly BrnPopoverGroupCommand<Member>[] = [],
): BrnPopoverGroupStep<Member> {
	return { state, commands, result: null };
}

function opened<Member>(state: BrnPopoverGroupState<Member>, member: Member): BrnPopoverGroupStep<Member> {
	switch (state.kind) {
		case 'empty': {
			return stepTo({ kind: 'held', member });
		}
		case 'held': {
			if (state.member === member) return stepTo(state);
			return stepTo({ kind: 'held', member }, [{ type: 'hand-over', from: state.member, reason: 'sibling-open' }]);
		}
	}
}

function released<Member>(state: BrnPopoverGroupState<Member>, member: Member): BrnPopoverGroupStep<Member> {
	switch (state.kind) {
		case 'empty': {
			return stepTo(state);
		}
		case 'held': {
			return stepTo(state.member === member ? { kind: 'empty' } : state);
		}
	}
}

export function nextBrnPopoverGroupState<Member>(
	state: BrnPopoverGroupState<Member>,
	event: BrnPopoverGroupEvent<Member>,
): BrnPopoverGroupStep<Member> {
	switch (event.type) {
		case 'member-opened': {
			return opened(state, event.member);
		}
		case 'member-closed':
		case 'member-left': {
			return released(state, event.member);
		}
	}
}
