import type { BrnPopover, BrnTriggerId } from '@spartan-ng/brain/popover-next';
import type { BrnTooltip } from './brn-tooltip';
import type {
	BrnTooltipShowVia,
	BrnTooltipTriggerCommand,
	BrnTooltipTriggerEvent,
} from './model/brn-tooltip-trigger-model';

export interface BrnTooltipTriggerCommandHost {
	readonly element: HTMLElement;
	readonly trigger: BrnTriggerId | null;
	readonly tooltip: BrnTooltip | null;
	readonly popover: Pick<BrnPopover, 'hover'> | null;
	delay(): number;
	open(trigger: BrnTriggerId): void;
}

function show(via: BrnTooltipShowVia, host: BrnTooltipTriggerCommandHost): void {
	const { trigger, tooltip } = host;
	if (trigger === null) return;
	switch (via) {
		case 'hover': {
			tooltip?.enter(trigger, host.delay(), 'hover');
			return;
		}
		case 'focus': {
			tooltip?.enter(trigger, 0, 'focus');
			return;
		}
		case 'program': {
			host.open(trigger);
			return;
		}
	}
}

export function brnRunTooltipTriggerCommand(
	command: BrnTooltipTriggerCommand<EventTarget, PointerEvent>,
	host: BrnTooltipTriggerCommandHost,
): BrnTooltipTriggerEvent<EventTarget, PointerEvent> | null {
	const { element, trigger, tooltip, popover } = host;
	switch (command.type) {
		case 'show': {
			show(command.via, host);
			return null;
		}
		case 'read-text': {
			return { type: 'text-read', text: element.textContent, via: command.via };
		}
		case 'measure-overflow': {
			const overflowing = element.scrollWidth > element.clientWidth || element.scrollHeight > element.clientHeight;
			return { type: 'overflow-measured', overflowing, via: command.via };
		}
		case 'cancel-pending': {
			if (trigger !== null) tooltip?.cancelPending(trigger);
			return null;
		}
		case 'withdraw-hover': {
			if (trigger !== null) popover?.hover.triggerLeftNow(trigger, 'none');
			return null;
		}
		case 'leave': {
			if (trigger !== null) tooltip?.leaveTrigger(trigger, element, command.pointer);
			return null;
		}
		case 'end-focus': {
			if (trigger !== null) popover?.hover.triggerBlurred(trigger, 'none', command.to);
			return null;
		}
		case 'aim': {
			tooltip?.pointerAt(element, command.pointer);
			return null;
		}
		case 'hover-move': {
			if (trigger === null) return null;
			tooltip?.pointerAt(element, command.pointer);
			popover?.hover.triggerMoved(trigger, host.delay());
			return null;
		}
	}
}
