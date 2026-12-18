import { ChangeDetectionStrategy, Component } from '@angular/core';
import { HlmSheetImports } from '@spartan-ng/helm/sheet-next';

@Component({
	selector: 'spartan-sheet-root-ref',
	imports: [HlmSheetImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-sheet #sheet="brnSheet">
			<hlm-sheet-content *hlmSheetPortal>
				<h3 hlmSheetTitle>Profile</h3>
				<button (click)="sheet.api.close()">Done</button>
			</hlm-sheet-content>
		</hlm-sheet>
		<button (click)="sheet.api.open()">Edit</button>
	`,
})
export class SheetRootRef {}
