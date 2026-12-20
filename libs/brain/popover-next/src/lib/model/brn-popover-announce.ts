import type { BrnClosedCause } from './brn-popover-command';
import type {
	BrnPopoverChangeReason,
	BrnPopoverCommand,
	BrnPopoverEvent,
	BrnPopoverOpenedBy,
	BrnPopoverState,
	BrnPopoverStep,
} from './brn-popover-model';
import { ownerTrigger } from './brn-popover-owner';

type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;

export function brnPopoverOpenedBy(state: OpenState): BrnPopoverOpenedBy {
	const owner = state.owner;
	switch (owner.kind) {
		case 'program': {
			return 'program';
		}
		case 'trigger': {
			return owner.gesture.kind === 'hover' ? 'hover' : 'press';
		}
		case 'area': {
			return 'press';
		}
	}
}

function shows(state: BrnPopoverState): boolean {
	switch (state.kind) {
		case 'open':
		case 'closing': {
			return true;
		}
		case 'closed':
		case 'destroyed': {
			return false;
		}
	}
}

function sameOpening(before: OpenState, after: OpenState): boolean {
	return (
		ownerTrigger(before.owner) === ownerTrigger(after.owner) && brnPopoverOpenedBy(before) === brnPopoverOpenedBy(after)
	);
}

function opened(before: BrnPopoverState, after: BrnPopoverState): BrnPopoverCommand[] {
	if (after.kind !== 'open') return [];
	if (before.kind === 'open' && sameOpening(before, after)) return [];
	return [{ type: 'announce-opened', by: brnPopoverOpenedBy(after) }];
}

function closedFor(after: BrnPopoverState): BrnPopoverChangeReason {
	switch (after.kind) {
		case 'closing': {
			return after.reason;
		}
		case 'closed': {
			return after.lastClose?.reason ?? 'none';
		}
		case 'open':
		case 'destroyed': {
			return 'none';
		}
	}
}

function closedCause(event: BrnPopoverEvent): BrnClosedCause {
	return event.type === 'trigger-removed' || event.type === 'owner-gone' ? 'owner-removed' : 'other';
}

export function brnAnnounced<M extends Pick<BrnPopoverStep, 'state' | 'commands'>>(
	before: BrnPopoverState,
	event: BrnPopoverEvent,
	step: M,
): M {
	const after = step.state;
	const closed: BrnPopoverCommand[] =
		before.kind === 'open' && after.kind !== 'open'
			? [{ type: 'announce-closed', reason: closedFor(after), cause: closedCause(event) }]
			: [];
	const hidden: BrnPopoverCommand[] = shows(before) && !shows(after) ? [{ type: 'announce-hidden' }] : [];
	const announced = [...opened(before, after), ...closed, ...hidden];
	return announced.length === 0 ? step : { ...step, commands: [...step.commands, ...announced] };
}
