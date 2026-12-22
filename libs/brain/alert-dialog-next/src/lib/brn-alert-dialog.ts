import { Directive, type Provider, inject, input } from '@angular/core';
import {
	BRN_DIALOG_BACKDROP_DEFAULTS,
	type BrnDialogBackdropOptions,
	BrnDialogClose,
	BrnDialogDescription,
	BrnDialogNesting,
	BrnDialogPopup,
	BrnDialogTitle,
	BrnDialogTrigger,
	BrnDialogViewport,
	provideBrnDialogNestedBackdrop,
} from '@spartan-ng/brain/dialog-next';
import {
	type BrnInitialFocus,
	BrnPopover,
	BrnPopoverPortal,
	brnDragOutsidePress,
	provideBrnPopoverFamily,
	provideBrnPopoverInstantRule,
} from '@spartan-ng/brain/popover-next';

export function provideBrnAlertDialogBackdrop(
	backdropClass: string,
	options: BrnDialogBackdropOptions = BRN_DIALOG_BACKDROP_DEFAULTS,
): Provider {
	return provideBrnDialogNestedBackdrop(backdropClass, options);
}

const family = provideBrnPopoverFamily('brnAlertDialog');

@Directive({
	selector: '[brnAlertDialog],brn-alert-dialog',
	exportAs: 'brnAlertDialog',
	providers: [provideBrnPopoverInstantRule('press-popup'), provideBrnAlertDialogBackdrop('')],
	hostDirectives: [
		{
			directive: BrnPopover,
			inputs: ['open', 'defaultOpen', 'triggerId', 'defaultTriggerId', 'keepMounted', 'finalFocus', 'handle'],
			outputs: ['openChange', 'openChangeDetails', 'openChangeComplete'],
		},
		BrnDialogNesting,
	],
})
export class BrnAlertDialog {
	private readonly _popover = inject(BrnPopover);
	public readonly initialFocus = input<BrnInitialFocus>(true);

	public readonly api = this._popover.api;
	public readonly isOpen = this._popover.isOpen;

	constructor() {
		this._popover.behavior.use({
			outsidePress: brnDragOutsidePress,
			closeOnOutsidePress: () => false,
			closeOnFocusOut: () => false,
			initialFocus: () => this.initialFocus(),
			role: () => 'alertdialog',
			modalScrollLock: () => 'immediate',
		});
	}
}

@Directive({
	selector: '[brnAlertDialogTrigger]',
	exportAs: 'brnAlertDialogTrigger',
	providers: [family],
	hostDirectives: [BrnDialogTrigger],
})
export class BrnAlertDialogTrigger {}

@Directive({
	selector: '[brnAlertDialogPortal]',
	exportAs: 'brnAlertDialogPortal',
	providers: [family],
	hostDirectives: [
		{
			directive: BrnPopoverPortal,
			inputs: [
				'brnPopoverPortalContext: brnAlertDialogPortalContext',
				'brnPopoverPortalHandle: brnAlertDialogPortalHandle',
				'brnPopoverPortalContainer: brnAlertDialogPortalContainer',
			],
		},
	],
})
export class BrnAlertDialogPortal {}

@Directive({
	selector: '[brnAlertDialogPopup]',
	exportAs: 'brnAlertDialogPopup',
	providers: [family],
	hostDirectives: [BrnDialogPopup],
})
export class BrnAlertDialogPopup {}

@Directive({
	selector: '[brnAlertDialogClose]',
	exportAs: 'brnAlertDialogClose',
	providers: [family],
	hostDirectives: [BrnDialogClose],
})
export class BrnAlertDialogClose {}

@Directive({
	selector: '[brnAlertDialogTitle]',
	exportAs: 'brnAlertDialogTitle',
	providers: [family],
	hostDirectives: [BrnDialogTitle],
})
export class BrnAlertDialogTitle {}

@Directive({
	selector: '[brnAlertDialogDescription]',
	exportAs: 'brnAlertDialogDescription',
	providers: [family],
	hostDirectives: [BrnDialogDescription],
})
export class BrnAlertDialogDescription {}

@Directive({
	selector: '[brnAlertDialogViewport]',
	exportAs: 'brnAlertDialogViewport',
	hostDirectives: [BrnDialogViewport],
})
export class BrnAlertDialogViewport {}
