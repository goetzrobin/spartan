import { requestClose } from './brn-popover-close-request';
import type { BrnBubbledEvent } from './brn-popover-command';
import { BRN_NO_BUBBLES } from './brn-popover-context';
import type { BrnPopoverContext, BrnPopoverEvent, BrnPopoverState, BrnPopoverStep } from './brn-popover-model';
import { anchorTrigger, ownerTrigger } from './brn-popover-owner';
import { releaseWhileOpen } from './brn-popover-release';
import type { BrnPopoverBubbles } from './brn-popover-step-model';
import { unchanged } from './brn-popover-steps';

type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;

function bubbles(context: BrnPopoverContext): BrnPopoverBubbles {
	return context.bubbles ?? BRN_NO_BUBBLES;
}

export type BrnNestedEvent = Extract<
	BrnPopoverEvent,
	{ type: 'escape-key' | 'item-press' | 'popup-tab' | 'trigger-unhighlighted' }
>;

function bubbling(step: BrnPopoverStep, event: BrnBubbledEvent): BrnPopoverStep {
	if (step.request === null) return step;
	return { ...step, commands: [...step.commands, { type: 'bubble', event }] };
}

function escapeWhileOpen(state: OpenState, context: BrnPopoverContext): BrnPopoverStep {
	if (!context.closeOnEscape) return unchanged(state);
	const step = requestClose(state, 'escape-key', 'final', context);
	return bubbles(context).escapeKey ? bubbling(step, { type: 'escape-key' }) : step;
}

function itemPressWhileOpen(state: OpenState, context: BrnPopoverContext): BrnPopoverStep {
	if (!bubbles(context).itemPress) return requestClose(state, 'item-press', 'final', context);
	return bubbling(requestClose(state, 'item-press', null, context), { type: 'item-press' });
}

function popupTabWhileOpen(state: OpenState, backward: boolean, context: BrnPopoverContext): BrnPopoverStep {
	if (bubbles(context).popupTab) {
		return { state, commands: [{ type: 'bubble', event: { type: 'popup-tab', backward } }], request: null };
	}
	const forward = !backward && ownerTrigger(state.owner) !== null;
	return requestClose(state, 'focus-out', forward ? 'after-trigger' : 'trigger', context);
}

function unhighlightedWhileOpen(
	state: OpenState,
	event: Extract<BrnNestedEvent, { type: 'trigger-unhighlighted' }>,
	context: BrnPopoverContext,
): BrnPopoverStep {
	if (anchorTrigger(state.owner) !== event.trigger) return unchanged(state);
	return releaseWhileOpen(state, { kind: 'after-delay', closeDelay: event.closeDelay }, context);
}

export function brnNestedWhileOpen(
	state: OpenState,
	event: BrnNestedEvent,
	context: BrnPopoverContext,
): BrnPopoverStep {
	switch (event.type) {
		case 'escape-key': {
			return escapeWhileOpen(state, context);
		}
		case 'item-press': {
			return itemPressWhileOpen(state, context);
		}
		case 'popup-tab': {
			return popupTabWhileOpen(state, event.backward, context);
		}
		case 'trigger-unhighlighted': {
			return unhighlightedWhileOpen(state, event, context);
		}
	}
}
