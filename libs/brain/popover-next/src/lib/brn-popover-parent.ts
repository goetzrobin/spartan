import { inject } from '@angular/core';
import { BrnPopover } from './brn-popover';

export function injectBrnPopoverParent(part: string): BrnPopover {
	const popover = inject(BrnPopover, { optional: true });
	if (popover === null) throw new Error(`BrnPopover: ${part} must be placed inside an element with brnPopover.`);
	return popover;
}
