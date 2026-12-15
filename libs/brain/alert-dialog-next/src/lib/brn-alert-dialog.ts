import { Directive, type Provider, inject, input } from '@angular/core';
import {
	BRN_DIALOG_BACKDROP_DEFAULTS,
	type BrnDialogBackdropOptions,
	BrnDialogNesting,
	BrnDialogNestingHooks,
	BrnDialogViewport,
	provideBrnDialogNestedBackdrop,
	provideBrnDialogPopover,
} from '@spartan-ng/brain/dialog-next';
import {
	type BrnInitialFocus,
	BrnPopover,
	BrnPopoverClose,
	BrnPopoverContent,
	BrnPopoverDescription,
	BrnPopoverPortal,
	BrnPopoverTitle,
	BrnPopoverTrigger,
	provideBrnPopoverFamily,
	provideBrnPopoverInstantRule,
} from '@spartan-ng/brain/popover-next';

export function provideBrnAlertDialogBackdrop(
	backdropClass: string,
	options: BrnDialogBackdropOptions = BRN_DIALOG_BACKDROP_DEFAULTS,
): Provider {
	return provideBrnDialogNestedBackdrop(backdropClass, options);
}

const family = provideBrnPopoverFamily('brnAlertDialog', 'brnAlertDialogPopup');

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
			closeOnOutsidePress: () => false,
			closeOnFocusOut: () => false,
			initialFocus: () => this.initialFocus(),
			role: () => 'alertdialog',
		});
	}
}

@Directive({
	selector: '[brnAlertDialogTrigger]',
	exportAs: 'brnAlertDialogTrigger',
	providers: [family],
	hostDirectives: [{ directive: BrnPopoverTrigger, inputs: ['id', 'disabled', 'handle', 'payload'] }],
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
	hostDirectives: [{ directive: BrnPopoverContent, inputs: ['id', 'aria-describedby'] }, BrnDialogNestingHooks],
})
export class BrnAlertDialogPopup {}

@Directive({
	selector: '[brnAlertDialogClose]',
	exportAs: 'brnAlertDialogClose',
	providers: [family, provideBrnDialogPopover()],
	hostDirectives: [{ directive: BrnPopoverClose, inputs: ['disabled'] }],
})
export class BrnAlertDialogClose {}

@Directive({
	selector: '[brnAlertDialogTitle]',
	exportAs: 'brnAlertDialogTitle',
	providers: [family],
	hostDirectives: [{ directive: BrnPopoverTitle, inputs: ['id'] }],
})
export class BrnAlertDialogTitle {}

@Directive({
	selector: '[brnAlertDialogDescription]',
	exportAs: 'brnAlertDialogDescription',
	providers: [family],
	hostDirectives: [{ directive: BrnPopoverDescription, inputs: ['id'] }],
})
export class BrnAlertDialogDescription {}

@Directive({
	selector: '[brnAlertDialogViewport]',
	exportAs: 'brnAlertDialogViewport',
	hostDirectives: [BrnDialogViewport],
})
export class BrnAlertDialogViewport {}
