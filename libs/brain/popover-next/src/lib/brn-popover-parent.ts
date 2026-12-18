import { InjectionToken, type Provider, inject } from '@angular/core';
import { BrnPopover } from './brn-popover';
import { BRN_POPOVER_PARENT } from './brn-popover-nesting';

interface BrnPopoverFamily {
	readonly name: string;
	readonly popup: string;
}

export const BRN_POPOVER_FAMILY = new InjectionToken<BrnPopoverFamily>('BrnPopoverFamily');

export function provideBrnPopoverFamily(name: string, popup = `${name}Popup`): Provider {
	return { provide: BRN_POPOVER_FAMILY, useValue: { name, popup } };
}

export function brnPopoverFamilyMessage(message: string): string {
	const family = inject(BRN_POPOVER_FAMILY, { optional: true });
	if (family === null) return message;
	const label = family.name.charAt(0).toUpperCase() + family.name.slice(1);
	return message
		.replaceAll('brnPopoverPopup', family.popup)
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

export function provideBrnPopoverParent(): Provider {
	return {
		provide: BRN_POPOVER_PARENT,
		useFactory: () => {
			const parent = inject(BrnPopover, { skipSelf: true, optional: true });
			if (parent === null) {
				throw new Error(
					'BrnPopover: provideBrnPopoverParent() found no popover around this one. ' +
						'A nested popover closes with the popover whose popup holds it. ' +
						'Fix: place the nested popover inside the popup of an element with `brnPopover`.',
				);
			}
			return parent;
		},
	};
}
