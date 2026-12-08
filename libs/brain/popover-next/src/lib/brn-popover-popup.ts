import { Directive, inject } from '@angular/core';
import { brnPopoverFamilyMessage, injectBrnPopoverParent } from './brn-popover-parent';
import { BrnPopoverPortal } from './brn-popover-portal';

@Directive({
	selector: '[brnPopoverPopup]',
	host: {
		'[attr.data-open]': '_popover.isOpen() ? "" : null',
		'[attr.data-closed]': '_popover.isOpen() ? null : ""',
		'[attr.data-starting-style]': '_popover.startingStyle() ? "" : null',
		'[attr.data-ending-style]': '_popover.endingStyle() ? "" : null',
	},
})
export class BrnPopoverPopup {
	protected readonly _popover = injectBrnPopoverParent('brnPopoverContent');

	constructor() {
		const portal = inject(BrnPopoverPortal, { optional: true });
		if (portal === null || portal !== this._popover.parts.portal()) {
			throw new Error(
				brnPopoverFamilyMessage(
					'BrnPopover: brnPopoverContent must be placed inside an element with *brnPopoverPortal.',
				),
			);
		}
	}
}
