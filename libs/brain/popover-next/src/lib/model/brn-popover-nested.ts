import { requestClose, requestCloseFor, staying } from './brn-popover-close-request';
import type { BrnBubbledEvent } from './brn-popover-command';
import type {
	BrnPopoverCommand,
	BrnPopoverContext,
	BrnPopoverEvent,
	BrnPopoverState,
	BrnPopoverStep,
} from './brn-popover-model';
import { BRN_BY_REQUEST, anchorTrigger, ownerTrigger } from './brn-popover-owner';
import { releaseWhileOpen } from './brn-popover-release';
import { brnSiblingHoveredWhileOpen } from './brn-popover-sibling';
import { unchanged } from './brn-popover-steps';
import { brnTabOut } from './brn-popover-tab-out';

type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;

export type BrnNestedEvent = Extract<
	BrnPopoverEvent,
	{ type: 'escape-key' | 'close-requested' | 'item-press' | 'popup-tab' | 'trigger-unhighlighted' }
>;

function bubbling(step: BrnPopoverStep, event: BrnBubbledEvent): BrnPopoverStep {
	if (step.request === null) return step;
	return { ...step, commands: [...step.commands, { type: 'bubble', event }] };
}

function escapeWhileOpen(state: OpenState, context: BrnPopoverContext): BrnPopoverStep {
	if (!context.closeOnEscape) return unchanged(state);
	const step = requestClose(state, 'escape-key', 'final', context);
	return context.bubbles.escapeKey ? bubbling(step, { type: 'escape-key' }) : step;
}

function closeRequestedWhileOpen(state: OpenState, cancelable: boolean, context: BrnPopoverContext): BrnPopoverStep {
	const step = requestClose(state, 'close-watcher', 'final', context);
	return cancelable || step.request === null ? step : { ...step, refused: { kind: 'not-cancelable' } };
}

function itemPressWhileOpen(state: OpenState, context: BrnPopoverContext): BrnPopoverStep {
	if (!context.bubbles.itemPress) return requestClose(state, 'item-press', 'final', context);
	return bubbling(requestClose(state, 'item-press', null, context), { type: 'item-press' });
}

function popupTabWhileOpen(state: OpenState, backward: boolean, context: BrnPopoverContext): BrnPopoverStep {
	if (context.bubbles.popupTab && !backward) {
		return { state, commands: [{ type: 'bubble', event: { type: 'popup-tab', backward } }], request: null };
	}
	const trigger = ownerTrigger(state.owner);
	if (!backward && trigger !== null) return brnTabOut(state, 'after-trigger', context);
	const focus: BrnPopoverCommand = {
		type: 'focus',
		target: 'trigger',
		when: 'always',
		trigger,
		source: { kind: 'tab' },
		ring: 'browser',
	};
	const step = requestCloseFor(
		state,
		{ reason: 'focus-out', focus: null, cause: 'dismissed', by: BRN_BY_REQUEST },
		context,
		staying(state),
	);
	return { ...step, commands: [...step.commands, focus] };
}

function unhighlightedWhileOpen(
	state: OpenState,
	event: Extract<BrnNestedEvent, { type: 'trigger-unhighlighted' }>,
	context: BrnPopoverContext,
): BrnPopoverStep {
	if (anchorTrigger(state.owner) !== event.trigger) return unchanged(state);
	switch (event.cause) {
		case 'pointer-on-sibling': {
			return brnSiblingHoveredWhileOpen(state, event.timing, context);
		}
		case 'moved-away': {
			return releaseWhileOpen(state, event.timing, context, 'none');
		}
	}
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
		case 'close-requested': {
			return closeRequestedWhileOpen(state, event.cancelable, context);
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
