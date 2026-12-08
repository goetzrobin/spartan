import { InjectionToken, type Provider, inject } from '@angular/core';
import { BrnPopover } from './brn-popover';
import type { BrnInstantRule } from './model/brn-popover-model';

export const BRN_POPOVER_FAMILY = new InjectionToken<string>('BrnPopoverFamily');

export function provideBrnPopoverFamily(name: string): Provider {
	return { provide: BRN_POPOVER_FAMILY, useValue: name };
}

export const BRN_POPOVER_INSTANT_RULE = new InjectionToken<BrnInstantRule>('BrnPopoverInstantRule', {
	factory: () => 'press-popup',
});

export function provideBrnPopoverInstantRule(rule: BrnInstantRule): Provider {
	return { provide: BRN_POPOVER_INSTANT_RULE, useValue: rule };
}

export function brnPopoverFamilyMessage(message: string): string {
	const family = inject(BRN_POPOVER_FAMILY, { optional: true });
	if (family === null) return message;
	const label = family.charAt(0).toUpperCase() + family.slice(1);
	return message.replaceAll('brnPopover', family).replaceAll('BrnPopover', label);
}

export function injectBrnPopoverParent(part: string): BrnPopover {
	const popover = inject(BrnPopover, { optional: true });
	if (popover === null) {
		throw new Error(brnPopoverFamilyMessage(`BrnPopover: ${part} must be placed inside an element with brnPopover.`));
	}
	return popover;
}
