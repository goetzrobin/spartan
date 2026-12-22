import type { BrnPopoverCommand, BrnPopoverEvent, BrnPopoverState, BrnTriggerId } from './brn-popover-model';

export type BrnPopoverOwnerChange =
	| { readonly kind: 'moved'; readonly from: BrnTriggerId | null; readonly to: BrnTriggerId }
	| { readonly kind: 'renamed'; readonly from: BrnTriggerId; readonly to: BrnTriggerId }
	| { readonly kind: 'unowned-open' }
	| { readonly kind: 'closing' }
	| { readonly kind: 'closed' };

type BrnPopoverPresence =
	| { readonly kind: 'shown'; readonly trigger: BrnTriggerId }
	| { readonly kind: 'unowned-open' }
	| { readonly kind: 'closing' }
	| { readonly kind: 'closed' };

function presenceOf(state: BrnPopoverState): BrnPopoverPresence {
	switch (state.kind) {
		case 'open': {
			const trigger = state.owner.trigger;
			return trigger === null ? { kind: 'unowned-open' } : { kind: 'shown', trigger };
		}
		case 'closing': {
			return { kind: 'closing' };
		}
		case 'closed':
		case 'suspended':
		case 'destroyed': {
			return { kind: 'closed' };
		}
	}
}

function shownTrigger(presence: BrnPopoverPresence): BrnTriggerId | null {
	switch (presence.kind) {
		case 'shown': {
			return presence.trigger;
		}
		case 'unowned-open':
		case 'closing':
		case 'closed': {
			return null;
		}
	}
}

function brnPopoverOwnerChange(before: BrnPopoverState, after: BrnPopoverState): BrnPopoverOwnerChange | null {
	const from = presenceOf(before);
	const to = presenceOf(after);
	switch (to.kind) {
		case 'shown': {
			const previous = shownTrigger(from);
			return previous === to.trigger ? null : { kind: 'moved', from: previous, to: to.trigger };
		}
		case 'unowned-open':
		case 'closing':
		case 'closed': {
			return from.kind === to.kind ? null : { kind: to.kind };
		}
	}
}

function ownerChangeOf(
	before: BrnPopoverState,
	after: BrnPopoverState,
	event: BrnPopoverEvent,
): BrnPopoverOwnerChange | null {
	const change = brnPopoverOwnerChange(before, after);
	if (change?.kind !== 'moved' || change.from === null) return change;
	return event.type === 'trigger-renamed' ? { kind: 'renamed', from: change.from, to: change.to } : change;
}

export function brnWithOwnerChange(
	before: BrnPopoverState,
	after: BrnPopoverState,
	event: BrnPopoverEvent,
	commands: readonly BrnPopoverCommand[],
): readonly BrnPopoverCommand[] {
	const change = ownerChangeOf(before, after, event);
	return change === null ? commands : [...commands, { type: 'owner-changed', change }];
}
