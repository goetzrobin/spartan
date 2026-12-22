import { Directive, inject } from '@angular/core';
import {
	BrnPopover,
	brnDragOutsidePress,
	provideBrnPopoverFamily,
	provideBrnPopoverInstantRule,
} from '@spartan-ng/brain/popover-next';

@Directive({
	selector: '[brnHoverCard],brn-hover-card',
	exportAs: 'brnHoverCard',
	providers: [provideBrnPopoverFamily('brnHoverCard'), provideBrnPopoverInstantRule('hover-popup')],
	hostDirectives: [
		{
			directive: BrnPopover,
			inputs: [
				'open',
				'defaultOpen',
				'triggerId',
				'defaultTriggerId',
				'side',
				'align',
				'sideOffset',
				'alignOffset',
				'collisionPadding',
				'sideCollision',
				'alignCollision',
				'fallbackAxisSide',
				'arrowPadding',
				'trackPosition',
				'keepMounted',
				'handle',
				'anchor',
			],
			outputs: ['openChange', 'openChangeDetails', 'openChangeComplete'],
		},
	],
})
export class BrnHoverCard {
	private readonly _popover = inject(BrnPopover);
	public readonly api = this._popover.api;
	public readonly isOpen = this._popover.isOpen;

	constructor() {
		this._popover.parts.inline.enable();
		this._popover.behavior.use({
			outsidePress: brnDragOutsidePress,
			ownerChanged: (change) => {
				this._popover.parts.inline.ownerChanged(change);
			},
		});
	}
}
