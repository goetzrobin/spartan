import { Directive } from '@angular/core';
import { injectBrnPopoverParent } from './brn-popover-parent';

@Directive({
	selector: '[brnPopoverPopup]',
	host: {
		'[attr.data-open]': '_popover.isOpen() ? "" : null',
		'[attr.data-closed]': '_popover.isOpen() ? null : ""',
		'[attr.data-starting-style]': '_popover.startingStyle() ? "" : null',
		'[attr.data-ending-style]': '_popover.endingStyle() ? "" : null',
		'[style.position]': '_popover.surface === null ? "fixed" : null',
	},
})
export class BrnPopoverPopup {
	protected readonly _popover = injectBrnPopoverParent('brnPopoverContent');
}
