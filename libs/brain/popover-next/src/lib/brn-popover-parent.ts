import { InjectionToken, type Provider, inject } from '@angular/core';
import { BrnPopover } from './brn-popover';

interface BrnPopoverFamily {
	readonly name: string;
	readonly popup: string;
}

export const BRN_POPOVER_FAMILY = new InjectionToken<BrnPopoverFamily>('BrnPopoverFamily');

export function provideBrnPopoverFamily(name: string, popup = `${name}Content`): Provider {
	return { provide: BRN_POPOVER_FAMILY, useValue: { name, popup } };
}

export function brnPopoverFamilyMessage(message: string): string {
	const family = inject(BRN_POPOVER_FAMILY, { optional: true });
	if (family === null) return message;
	const label = family.name.charAt(0).toUpperCase() + family.name.slice(1);
	return message
		.replaceAll('brnPopoverContent', family.popup)
		.replaceAll('brnPopover', family.name)
		.replaceAll('BrnPopover', label);
}

export function injectBrnPopoverParent(part: string): BrnPopover {
	const popover = inject(BrnPopover, { optional: true });
	if (popover === null) {
		throw new Error(
			brnPopoverFamilyMessage(
				`BrnPopover: ${part} must be placed inside an element with brnPopover. ` +
					'It reads its state from that element. ' +
					`Fix: wrap ${part} in an element with \`brnPopover\`.`,
			),
		);
	}
	return popover;
}
