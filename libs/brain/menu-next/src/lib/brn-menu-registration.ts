import type { BrnPointerType } from '@spartan-ng/brain/core';
import {
	type BrnPopover,
	type BrnTriggerId,
	type BrnTriggerPress,
	toBrnTriggerId,
} from '@spartan-ng/brain/popover-next';

export interface BrnMenuTriggerEntry {
	readonly id: BrnTriggerId;
	unregister(): void;
}

export function brnRegisterMenuTrigger(
	popover: BrnPopover,
	element: HTMLElement,
	id: string,
	disabled: () => boolean,
): BrnMenuTriggerEntry {
	const trigger = toBrnTriggerId(id);
	const { unregister } = popover.owner().registerTrigger(trigger, {
		element,
		disabled,
		payload: () => undefined,
		closeDelay: () => 0,
		press: (): BrnTriggerPress => 'toggles',
	});
	return { id: trigger, unregister };
}

export function brnPointerInput(event: PointerEvent): BrnPointerType {
	if (event.pointerType === 'touch') return 'touch';
	return event.pointerType === 'pen' ? 'pen' : 'mouse';
}
