import type { BrnClosedCause } from './brn-popover-command';
import { brnPopoverMounted } from './brn-popover-derived';
import type {
	BrnPopoverCommand,
	BrnPopoverEvent,
	BrnPopoverOpenedBy,
	BrnPopoverState,
	BrnPopoverStep,
} from './brn-popover-model';
import { ownerTrigger } from './brn-popover-owner';
import { brnPopoverReason } from './brn-popover-reason';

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
		case 'suspended':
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

const OWNER_REMOVED: readonly BrnPopoverEvent['type'][] = ['trigger-removed', 'trigger-replaced', 'owner-gone'];

function closedCause(event: BrnPopoverEvent): BrnClosedCause {
	return OWNER_REMOVED.includes(event.type) ? 'owner-removed' : 'other';
}

export function brnAnnounced<M extends Pick<BrnPopoverStep, 'state' | 'commands'>>(
	before: BrnPopoverState,
	event: BrnPopoverEvent,
	step: M,
): M {
	const after = step.state;
	const closed: BrnPopoverCommand[] =
		before.kind === 'open' && after.kind !== 'open'
			? [{ type: 'announce-closed', reason: brnPopoverReason(after) ?? 'none', cause: closedCause(event) }]
			: [];
	const hidden: BrnPopoverCommand[] = shows(before) && !shows(after) ? [{ type: 'announce-hidden' }] : [];
	const mounted: BrnPopoverCommand[] =
		!brnPopoverMounted(before) && brnPopoverMounted(after) ? [{ type: 'announce-mounted' }] : [];
	const announced = [...mounted, ...opened(before, after), ...closed, ...hidden];
	return announced.length === 0 ? step : { ...step, commands: [...step.commands, ...announced] };
}
