import { ChangeDetectionStrategy, Component } from '@angular/core';
import { HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog-next';
import { HlmDialogImports } from '@spartan-ng/helm/dialog-next';

@Component({
	selector: 'spartan-dialog-root-ref',
	imports: [HlmAlertDialogImports, HlmDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-dialog #dialog="brnDialog">
			<hlm-dialog-content *hlmDialogPortal>
				<h2 hlmDialogTitle>Name</h2>
				<button (click)="dialog.api.close()">Done</button>
			</hlm-dialog-content>
		</hlm-dialog>
		<button (click)="dialog.api.open()">Rename</button>

		<hlm-alert-dialog #alert="brnAlertDialog">
			<hlm-alert-dialog-content *hlmAlertDialogPortal>
				<h2 hlmAlertDialogTitle>Delete the file?</h2>
				<button (click)="alert.api.close()">Keep</button>
			</hlm-alert-dialog-content>
		</hlm-alert-dialog>
		<button (click)="alert.api.open()">Delete</button>
	`,
})
export class DialogRootRef {}
