import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
	BrnAlertDialog,
	BrnAlertDialogPopup,
	BrnAlertDialogPortal,
	BrnAlertDialogTrigger,
} from '@spartan-ng/brain/alert-dialog-next';
import { BrnDialog, BrnDialogPopup, BrnDialogPortal, BrnDialogTrigger } from '@spartan-ng/brain/dialog-next';

@Component({
	selector: 'spartan-dialog-parts',
	imports: [
		BrnAlertDialog,
		BrnAlertDialogPopup,
		BrnAlertDialogPortal,
		BrnAlertDialogTrigger,
		BrnDialog,
		BrnDialogPopup,
		BrnDialogPortal,
		BrnDialogTrigger,
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAlertDialog>
			<button brnAlertDialogTrigger>Open</button>
			<div brnAlertDialogPopup *brnAlertDialogPortal="let ctx" class="p-4">Details</div>
		</div>
		<div brnDialog>
			<button brnDialogTrigger>Open</button>
			<div brnDialogPopup *brnDialogPortal="let ctx" class="p-4">Details</div>
		</div>
	`,
})
export class DialogParts {}
