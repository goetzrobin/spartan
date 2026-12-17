import { ChangeDetectionStrategy, Component } from '@angular/core';
import { HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';

@Component({
	selector: 'spartan-dialog-root-ref',
	imports: [HlmAlertDialogImports, HlmDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-dialog #dialog>
			<hlm-dialog-content *hlmDialogPortal>
				<h2 hlmDialogTitle>Name</h2>
				<button (click)="dialog.close()">Done</button>
			</hlm-dialog-content>
		</hlm-dialog>
		<button (click)="dialog.open()">Rename</button>

		<hlm-alert-dialog #alert>
			<hlm-alert-dialog-content *hlmAlertDialogPortal>
				<h2 hlmAlertDialogTitle>Delete the file?</h2>
				<button (click)="alert.close()">Keep</button>
			</hlm-alert-dialog-content>
		</hlm-alert-dialog>
		<button (click)="alert.open()">Delete</button>
	`,
})
export class DialogRootRef {}
