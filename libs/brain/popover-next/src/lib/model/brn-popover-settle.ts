import { brnAnnounced } from './brn-popover-announce';
import { brnPopoverFollowsHover } from './brn-popover-derived';
import type {
	BrnPopoverCommand,
	BrnPopoverContext,
	BrnPopoverEvent,
	BrnPopoverState,
	BrnPopoverStep,
} from './brn-popover-model';
import { brnCrossingSettled, brnReturnSettled } from './brn-popover-tracking';

type Move = Pick<BrnPopoverStep, 'state' | 'commands'>;

function withHoverTimersCancelled<M extends Move>(state: BrnPopoverState, move: M): M {
	if (!brnPopoverFollowsHover(state) || brnPopoverFollowsHover(move.state)) return move;
	const cancel: BrnPopoverCommand[] = [
		{ type: 'cancel-timer', timer: 'hover-close' },
		{ type: 'cancel-timer', timer: 'patient-click' },
	];
	return { ...move, commands: [...move.commands, ...cancel] };
}

export function brnSettled<M extends Move>(
	before: BrnPopoverState,
	event: BrnPopoverEvent,
	move: M,
	context: BrnPopoverContext,
): M {
	const cancelled = brnReturnSettled(before, brnCrossingSettled(before, withHoverTimersCancelled(before, move)));
	return context.announces ? brnAnnounced(before, event, cancelled) : cancelled;
}
