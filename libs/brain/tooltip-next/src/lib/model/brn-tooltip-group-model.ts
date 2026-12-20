import type { BrnMs } from '@spartan-ng/brain/core';
import type { BrnPopoverOpenedBy } from '@spartan-ng/brain/popover-next';

export interface BrnTooltipGroupOpen<Member> {
	readonly member: Member;
	readonly by: BrnPopoverOpenedBy;
}

export type BrnTooltipGroupState<Member> =
	| { kind: 'cold'; fading: readonly Member[] }
	| { kind: 'showing'; open: readonly BrnTooltipGroupOpen<Member>[]; fading: readonly Member[] }
	| { kind: 'warm'; fading: readonly Member[] };

export type BrnTooltipGroupEvent<Member> =
	| { type: 'member-opened'; member: Member; by: BrnPopoverOpenedBy }
	| { type: 'member-closed'; member: Member }
	| { type: 'member-trigger-removed'; member: Member }
	| { type: 'member-hidden'; member: Member }
	| { type: 'warm-window-elapsed' }
	| { type: 'timeout-changed' };

export type BrnTooltipGroupOutsideEvent = never;

export type BrnTooltipGroupCommand<Member> =
	| { type: 'start-timer'; timer: 'warm-window'; ms: BrnMs }
	| { type: 'cancel-timer'; timer: 'warm-window' }
	| { type: 'close-member'; member: Member; reason: 'sibling-open' };

export interface BrnTooltipGroupContext {
	readonly timeout: BrnMs;
}

export interface BrnTooltipGroupStep<Member> {
	state: BrnTooltipGroupState<Member>;
	commands: readonly BrnTooltipGroupCommand<Member>[];
}

export function brnTooltipGroupCold<Member>(): BrnTooltipGroupState<Member> {
	return { kind: 'cold', fading: [] };
}

function without<Member>(members: readonly Member[], member: Member): Member[] {
	return members.filter((other) => other !== member);
}

function closeAll<Member>(members: readonly Member[]): BrnTooltipGroupCommand<Member>[] {
	return members.map((member) => ({ type: 'close-member', member, reason: 'sibling-open' }));
}

function closesSiblings(by: BrnPopoverOpenedBy): boolean {
	switch (by) {
		case 'hover': {
			return true;
		}
		case 'press':
		case 'program': {
			return false;
		}
	}
}

function closable<Member>(open: BrnTooltipGroupOpen<Member>): boolean {
	switch (open.by) {
		case 'hover':
		case 'press': {
			return true;
		}
		case 'program': {
			return false;
		}
	}
}

function show<Member>(
	open: readonly BrnTooltipGroupOpen<Member>[],
	fading: readonly Member[],
	event: Extract<BrnTooltipGroupEvent<Member>, { type: 'member-opened' }>,
): BrnTooltipGroupStep<Member> {
	const others = open.filter((entry) => entry.member !== event.member);
	const stillFading = without(fading, event.member);
	const state: BrnTooltipGroupState<Member> = {
		kind: 'showing',
		open: [...others, { member: event.member, by: event.by }],
		fading: stillFading,
	};
	if (!closesSiblings(event.by)) return { state, commands: [] };
	const siblings = [...others.filter(closable).map((entry) => entry.member), ...stillFading];
	return { state, commands: closeAll(siblings) };
}

function memberOpened<Member>(
	state: BrnTooltipGroupState<Member>,
	event: Extract<BrnTooltipGroupEvent<Member>, { type: 'member-opened' }>,
): BrnTooltipGroupStep<Member> {
	switch (state.kind) {
		case 'cold': {
			return show([], state.fading, event);
		}
		case 'showing': {
			return show(state.open, state.fading, event);
		}
		case 'warm': {
			const step = show([], state.fading, event);
			return { state: step.state, commands: [{ type: 'cancel-timer', timer: 'warm-window' }, ...step.commands] };
		}
	}
}

function lastClosed<Member>(fading: readonly Member[], timeout: BrnMs): BrnTooltipGroupStep<Member> {
	if (timeout <= 0) return { state: { kind: 'cold', fading }, commands: [] };
	return { state: { kind: 'warm', fading }, commands: [{ type: 'start-timer', timer: 'warm-window', ms: timeout }] };
}

function memberClosed<Member>(
	state: BrnTooltipGroupState<Member>,
	member: Member,
	context: BrnTooltipGroupContext,
): BrnTooltipGroupStep<Member> {
	const fading = [...without(state.fading, member), member];
	switch (state.kind) {
		case 'cold':
		case 'warm': {
			return { state: { ...state, fading }, commands: [] };
		}
		case 'showing': {
			const open = state.open.filter((entry) => entry.member !== member);
			if (open.length > 0) return { state: { kind: 'showing', open, fading }, commands: [] };
			return lastClosed(fading, context.timeout);
		}
	}
}

function memberTriggerRemoved<Member>(
	state: BrnTooltipGroupState<Member>,
	member: Member,
): BrnTooltipGroupStep<Member> {
	const fading = [...without(state.fading, member), member];
	switch (state.kind) {
		case 'cold':
		case 'warm': {
			return { state: { ...state, fading }, commands: [] };
		}
		case 'showing': {
			const open = state.open.filter((entry) => entry.member !== member);
			if (open.length > 0) return { state: { kind: 'showing', open, fading }, commands: [] };
			return { state: { kind: 'cold', fading }, commands: [] };
		}
	}
}

function memberHidden<Member>(state: BrnTooltipGroupState<Member>, member: Member): BrnTooltipGroupStep<Member> {
	const fading = without(state.fading, member);
	switch (state.kind) {
		case 'cold':
		case 'warm': {
			return { state: { ...state, fading }, commands: [] };
		}
		case 'showing': {
			const open = state.open.filter((entry) => entry.member !== member);
			if (open.length > 0) return { state: { kind: 'showing', open, fading }, commands: [] };
			return { state: { kind: 'cold', fading }, commands: [] };
		}
	}
}

function windowElapsed<Member>(state: BrnTooltipGroupState<Member>): BrnTooltipGroupStep<Member> {
	switch (state.kind) {
		case 'cold':
		case 'showing': {
			return { state, commands: [] };
		}
		case 'warm': {
			return { state: { kind: 'cold', fading: state.fading }, commands: [] };
		}
	}
}

function timeoutChanged<Member>(
	state: BrnTooltipGroupState<Member>,
	context: BrnTooltipGroupContext,
): BrnTooltipGroupStep<Member> {
	switch (state.kind) {
		case 'cold':
		case 'showing': {
			return { state, commands: [] };
		}
		case 'warm': {
			if (context.timeout > 0) return lastClosed(state.fading, context.timeout);
			return {
				state: { kind: 'cold', fading: state.fading },
				commands: [{ type: 'cancel-timer', timer: 'warm-window' }],
			};
		}
	}
}

export function nextBrnTooltipGroupState<Member>(
	state: BrnTooltipGroupState<Member>,
	event: BrnTooltipGroupEvent<Member>,
	context: BrnTooltipGroupContext,
): BrnTooltipGroupStep<Member> {
	switch (event.type) {
		case 'member-opened': {
			return memberOpened(state, event);
		}
		case 'member-closed': {
			return memberClosed(state, event.member, context);
		}
		case 'member-trigger-removed': {
			return memberTriggerRemoved(state, event.member);
		}
		case 'member-hidden': {
			return memberHidden(state, event.member);
		}
		case 'warm-window-elapsed': {
			return windowElapsed(state);
		}
		case 'timeout-changed': {
			return timeoutChanged(state, context);
		}
	}
}

export function brnTooltipGroupWarm<Member>(
	state: BrnTooltipGroupState<Member>,
	context: BrnTooltipGroupContext,
): boolean {
	switch (state.kind) {
		case 'cold': {
			return false;
		}
		case 'showing':
		case 'warm': {
			return context.timeout > 0;
		}
	}
}
