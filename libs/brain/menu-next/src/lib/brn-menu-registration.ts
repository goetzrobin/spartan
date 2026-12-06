import { type BrnPopover, type BrnTriggerId, toBrnTriggerId } from '@spartan-ng/brain/popover-next';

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
	const unregister = popover.owner().registerTrigger(trigger, { element, disabled, payload: () => undefined });
	return { id: trigger, unregister };
}

export function brnPointerInput(event: PointerEvent): 'mouse' | 'touch' | 'pen' {
	if (event.pointerType === 'touch') return 'touch';
	return event.pointerType === 'pen' ? 'pen' : 'mouse';
}
