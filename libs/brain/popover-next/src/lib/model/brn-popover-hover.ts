import type {
	BrnPopoverContext,
	BrnPopoverEvent,
	BrnPopoverOwner,
	BrnPopoverState,
	BrnPopoverStep,
	BrnTriggerId,
} from './brn-popover-model';
import { brnHovering, requestClose, unchanged } from './brn-popover-steps';

type ClosedState = Extract<BrnPopoverState, { kind: 'closed' }>;
type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;
export type BrnHoverEvent = Extract<BrnPopoverEvent, { type: 'hover-enter' | 'hover-leave' | 'timer-elapsed' }>;

function only(state: BrnPopoverState, step: BrnPopoverStep['commands'][number]): BrnPopoverStep {
	return { state, commands: [step], request: null };
}

export function hoverWhileClosed(
	state: ClosedState,
	event: BrnHoverEvent,
	context: BrnPopoverContext,
	open: (owner: BrnPopoverOwner) => BrnPopoverStep,
): BrnPopoverStep {
	switch (event.type) {
		case 'hover-enter': {
			if (context.disabledTriggers.has(event.trigger)) return unchanged(state);
			return only(state, { type: 'start-timer', timer: 'hover-open', ms: event.delay, trigger: event.trigger });
		}
		case 'hover-leave': {
			return only(state, { type: 'cancel-timer', timer: 'hover-open' });
		}
		case 'timer-elapsed': {
			const trigger: BrnTriggerId | null = event.trigger;
			if (event.timer !== 'hover-open' || trigger === null || context.disabledTriggers.has(trigger)) {
				return unchanged(state);
			}
			return open({ kind: 'trigger', trigger, input: 'hover' });
		}
	}
}

export function hoverWhileOpen(state: OpenState, event: BrnHoverEvent, context: BrnPopoverContext): BrnPopoverStep {
	if (!brnHovering(state.owner)) return unchanged(state);
	switch (event.type) {
		case 'hover-enter': {
			return event.trigger === state.owner.trigger
				? only(state, { type: 'cancel-timer', timer: 'hover-close' })
				: unchanged(state);
		}
		case 'hover-leave': {
			return only(state, { type: 'start-timer', timer: 'hover-close', ms: event.closeDelay, trigger: null });
		}
		case 'timer-elapsed': {
			return event.timer === 'hover-close' ? requestClose(state, 'trigger-hover', null, context) : unchanged(state);
		}
	}
}
