import type { BrnPointerType } from '@spartan-ng/brain/core';
import {
	type BrnHandleRegistration,
	type BrnPopover,
	type BrnTriggerId,
	type BrnTriggerPress,
	toBrnTriggerId,
} from '@spartan-ng/brain/popover-next';

export interface BrnMenuTriggerEntry {
	readonly id: BrnTriggerId;
	unregister(): void;
	rename(to: string): BrnMenuTriggerEntry;
}

function brnMenuTriggerEntry(id: BrnTriggerId, registration: BrnHandleRegistration): BrnMenuTriggerEntry {
	return {
		id,
		unregister: registration.unregister,
		rename: (to) => {
			const next = toBrnTriggerId(to);
			return brnMenuTriggerEntry(next, registration.rename(next));
		},
	};
}

export function brnRegisterMenuTrigger(
	popover: BrnPopover,
	element: HTMLElement,
	id: string,
	disabled: () => boolean,
): BrnMenuTriggerEntry {
	const trigger = toBrnTriggerId(id);
	const registration = popover.owner().registerTrigger(trigger, {
		element,
		disabled,
		payload: () => undefined,
		closeDelay: () => 0,
		press: (): BrnTriggerPress => 'toggles',
	});
	return brnMenuTriggerEntry(trigger, registration);
}

export function brnPointerInput(event: PointerEvent): BrnPointerType {
	if (event.pointerType === 'touch') return 'touch';
	return event.pointerType === 'pen' ? 'pen' : 'mouse';
}
