import { Directive, type Provider, inject } from '@angular/core';
import {
	BRN_POPOVER_SURFACE,
	BrnPopover,
	BrnPopoverClose,
	BrnPopoverContent,
	BrnPopoverDescription,
	BrnPopoverPortal,
	BrnPopoverTitle,
	BrnPopoverTrigger,
} from '@spartan-ng/brain/popover-next';

export function provideBrnDialogBackdrop(backdropClass: string): Provider {
	return { provide: BRN_POPOVER_SURFACE, useValue: { backdropClass } };
}

@Directive({
	selector: '[brnDialog],brn-dialog',
	exportAs: 'brnDialog',
	providers: [provideBrnDialogBackdrop('')],
	hostDirectives: [
		{
			directive: BrnPopover,
			inputs: ['open', 'defaultOpen', 'triggerId', 'defaultTriggerId', 'modal', 'keepMounted', 'finalFocus', 'handle'],
			outputs: ['openChange', 'openChangeDetails', 'openChangeComplete'],
		},
	],
})
export class BrnDialog {
	private readonly _popover = inject(BrnPopover);
	public readonly api = this._popover.api;
	public readonly isOpen = this._popover.isOpen;
}

@Directive({
	selector: '[brnDialogTrigger]',
	exportAs: 'brnDialogTrigger',
	hostDirectives: [{ directive: BrnPopoverTrigger, inputs: ['id', 'disabled', 'handle', 'payload'] }],
})
export class BrnDialogTrigger {}

@Directive({
	selector: '[brnDialogPortal]',
	hostDirectives: [
		{
			directive: BrnPopoverPortal,
			inputs: ['brnPopoverPortalContext: brnDialogPortalContext', 'brnPopoverPortalHandle: brnDialogPortalHandle'],
		},
	],
})
export class BrnDialogPortal {}

@Directive({
	selector: '[brnDialogContent]',
	exportAs: 'brnDialogContent',
	hostDirectives: [{ directive: BrnPopoverContent, inputs: ['id'] }],
})
export class BrnDialogContent {}

@Directive({
	selector: '[brnDialogClose]',
	exportAs: 'brnDialogClose',
	hostDirectives: [BrnPopoverClose],
})
export class BrnDialogClose {}

@Directive({
	selector: '[brnDialogTitle]',
	exportAs: 'brnDialogTitle',
	hostDirectives: [{ directive: BrnPopoverTitle, inputs: ['id'] }],
})
export class BrnDialogTitle {}

@Directive({
	selector: '[brnDialogDescription]',
	exportAs: 'brnDialogDescription',
	hostDirectives: [{ directive: BrnPopoverDescription, inputs: ['id'] }],
})
export class BrnDialogDescription {}
