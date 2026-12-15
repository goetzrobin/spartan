import { Directive, computed, inject } from '@angular/core';
import { brnPopoverFamilyMessage, injectBrnPopoverParent } from './brn-popover-parent';
import { BrnPopoverPortal } from './brn-popover-portal';
import { brnPopoverPopupAnchoring } from './model/brn-popover-size-derived';

@Directive({
	selector: '[brnPopoverPopupBase]',
	host: {
		'[attr.data-open]': '_popover.isOpen() ? "" : null',
		'[attr.data-closed]': '_popover.isOpen() ? null : ""',
		'[attr.data-starting-style]': '_popover.startingStyle() ? "" : null',
		'[attr.data-ending-style]': '_popover.endingStyle() ? "" : null',
		'[style.position]': '_anchoring().position',
		'[style.top]': '_anchoring().top',
		'[style.right]': '_anchoring().right',
		'[style.bottom]': '_anchoring().bottom',
		'[style.left]': '_anchoring().left',
	},
})
export class BrnPopoverPopupBase {
	protected readonly _popover = injectBrnPopoverParent('brnPopoverContent');
	protected readonly _anchoring = computed(() =>
		brnPopoverPopupAnchoring(
			this._popover.parts.viewport() !== null,
			this._popover.api.placement()?.physicalSide ?? null,
		),
	);

	constructor() {
		const portal = inject(BrnPopoverPortal, { optional: true });
		if (portal === null || portal !== this._popover.parts.portal()) {
			throw new Error(
				brnPopoverFamilyMessage(
					'BrnPopover: brnPopoverContent must be placed inside an element with *brnPopoverPortal. ' +
						'The portal renders the content in the overlay. ' +
						'Fix: put `brnPopoverContent` on the top-level element of the `*brnPopoverPortal` template.',
				),
			);
		}
	}
}
