import { ChangeDetectionStrategy, Component } from '@angular/core';
import { BrnAlertDialog, BrnAlertDialogContent, BrnAlertDialogTrigger } from '@spartan-ng/brain/alert-dialog';
import { BrnDialog, BrnDialogContent, BrnDialogTrigger } from '@spartan-ng/brain/dialog';

@Component({
	selector: 'spartan-dialog-parts',
	imports: [
		BrnAlertDialog,
		BrnAlertDialogContent,
		BrnAlertDialogTrigger,
		BrnDialog,
		BrnDialogContent,
		BrnDialogTrigger,
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAlertDialog>
			<button brnAlertDialogTrigger>Open</button>
			<div *brnAlertDialogContent="let ctx" class="p-4">Details</div>
		</div>
		<div brnDialog>
			<button brnDialogTrigger>Open</button>
			<div *brnDialogContent="let ctx" class="p-4">Details</div>
		</div>
	`,
})
export class DialogParts {}
