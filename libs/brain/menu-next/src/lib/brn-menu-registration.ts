import type { BrnPointerType } from '@spartan-ng/brain/core';
import {
	type BrnHandleRegistration,
	type BrnPopover,
	type BrnTriggerId,
	type BrnTriggerPress,
	toBrnTriggerId,
} from '@spartan-ng/brain/popover-next';
import { brnMenuVirtualPress } from './model/brn-menu-navigation';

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

export type BrnMenuTriggerRegistration =
	{ readonly kind: 'unregistered' } | { readonly kind: 'registered'; readonly entry: BrnMenuTriggerEntry };

export function brnMenuTriggerRegisteredId(registration: BrnMenuTriggerRegistration): BrnTriggerId | null {
	switch (registration.kind) {
		case 'unregistered': {
			return null;
		}
		case 'registered': {
			return registration.entry.id;
		}
	}
}

export function brnRenameMenuTrigger(registration: BrnMenuTriggerRegistration, to: string): BrnMenuTriggerRegistration {
	switch (registration.kind) {
		case 'unregistered': {
			return registration;
		}
		case 'registered': {
			return { kind: 'registered', entry: registration.entry.rename(to) };
		}
	}
}

export function brnUnregisterMenuTrigger(registration: BrnMenuTriggerRegistration): void {
	switch (registration.kind) {
		case 'unregistered': {
			return;
		}
		case 'registered': {
			registration.entry.unregister();
			return;
		}
	}
}

export function brnPointerInput(event: PointerEvent): BrnPointerType {
	if (event.pointerType === 'touch') return 'touch';
	return event.pointerType === 'pen' ? 'pen' : 'mouse';
}

export function brnMenuPressInput(event: PointerEvent): BrnPointerType | 'keyboard' {
	return brnMenuVirtualPress(event) ? 'keyboard' : brnPointerInput(event);
}
