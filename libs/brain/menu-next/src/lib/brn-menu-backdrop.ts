import { Directive, computed, inject } from '@angular/core';
import { BrnPopover, brnPopoverChangedByHover, brnPopoverPresent } from '@spartan-ng/brain/popover-next';

function injectMenuPopover(): BrnPopover {
	const popover = inject(BrnPopover, { optional: true });
	if (popover === null) {
		throw new Error(
			'BrnMenuBackdrop: brnMenuBackdrop must be placed inside an element with brnMenu or brnSubmenu. ' +
				'It reads its state from that menu. Fix: put `brnMenuBackdrop` inside the element with `brnMenu`, beside its trigger.',
		);
	}
	return popover;
}

@Directive({
	selector: '[brnMenuBackdrop]',
	exportAs: 'brnMenuBackdrop',
	host: {
		role: 'presentation',
		'[attr.hidden]': '_shown() ? null : ""',
		'[style.pointer-events]': '_byHover() ? "none" : null',
		'[style.user-select]': '"none"',
		'[style.-webkit-user-select]': '"none"',
		'[attr.data-open]': '_popover.isOpen() ? "" : null',
		'[attr.data-closed]': '_popover.isOpen() ? null : ""',
		'[attr.data-starting-style]': '_popover.startingStyle() ? "" : null',
		'[attr.data-ending-style]': '_popover.endingStyle() ? "" : null',
	},
})
export class BrnMenuBackdrop {
	protected readonly _popover = injectMenuPopover();
	protected readonly _shown = computed(() => brnPopoverPresent(this._popover.api.state()));
	protected readonly _byHover = computed(() => brnPopoverChangedByHover(this._popover.api.state()));
}
