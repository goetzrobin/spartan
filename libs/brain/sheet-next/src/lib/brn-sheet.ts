import { Directive, type Provider, inject, input } from '@angular/core';
import {
	BRN_DIALOG_BACKDROP_DEFAULTS,
	BrnDialog,
	type BrnDialogBackdropOptions,
	BrnDialogClose,
	BrnDialogContent,
	BrnDialogDescription,
	BrnDialogTitle,
	BrnDialogTrigger,
	provideBrnDialogBackdrop,
} from '@spartan-ng/brain/dialog-next';
import { BrnPopoverPortal, type BrnSide, provideBrnPopoverFamily } from '@spartan-ng/brain/popover-next';

export function provideBrnSheetBackdrop(
	backdropClass: string,
	options: BrnDialogBackdropOptions = BRN_DIALOG_BACKDROP_DEFAULTS,
): Provider {
	return provideBrnDialogBackdrop(backdropClass, options);
}

const family = provideBrnPopoverFamily('brnSheet', 'brnSheetPopup');

@Directive({
	selector: '[brnSheet],brn-sheet',
	exportAs: 'brnSheet',
	hostDirectives: [
		{
			directive: BrnDialog,
			inputs: ['disablePointerDismissal', 'closeOnEscape', 'initialFocus', 'dialogRole', 'triggerRemoved'],
		},
	],
})
export class BrnSheet {
	private readonly _dialog = inject(BrnDialog);

	public readonly api = this._dialog.api;
	public readonly isOpen = this._dialog.isOpen;
}

@Directive({
	selector: '[brnSheetTrigger]',
	exportAs: 'brnSheetTrigger',
	providers: [family],
	hostDirectives: [BrnDialogTrigger],
})
export class BrnSheetTrigger {}

@Directive({
	selector: '[brnSheetPortal]',
	exportAs: 'brnSheetPortal',
	providers: [family],
	hostDirectives: [
		{
			directive: BrnPopoverPortal,
			inputs: [
				'brnPopoverPortalContext: brnSheetPortalContext',
				'brnPopoverPortalHandle: brnSheetPortalHandle',
				'brnPopoverPortalContainer: brnSheetPortalContainer',
			],
		},
	],
})
export class BrnSheetPortal {}

@Directive({
	selector: '[brnSheetPopup]',
	exportAs: 'brnSheetPopup',
	providers: [family],
	hostDirectives: [BrnDialogContent],
	host: { '[attr.data-side]': 'side()' },
})
export class BrnSheetPopup {
	public readonly side = input<BrnSide>('right');
}

@Directive({
	selector: '[brnSheetClose]',
	exportAs: 'brnSheetClose',
	providers: [family],
	hostDirectives: [BrnDialogClose],
})
export class BrnSheetClose {}

@Directive({
	selector: '[brnSheetTitle]',
	exportAs: 'brnSheetTitle',
	providers: [family],
	hostDirectives: [BrnDialogTitle],
})
export class BrnSheetTitle {}

@Directive({
	selector: '[brnSheetDescription]',
	exportAs: 'brnSheetDescription',
	providers: [family],
	hostDirectives: [BrnDialogDescription],
})
export class BrnSheetDescription {}
