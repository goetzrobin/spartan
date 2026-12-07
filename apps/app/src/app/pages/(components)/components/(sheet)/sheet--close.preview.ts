import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { BrnSheet } from '@spartan-ng/brain/sheet';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSheetImports } from '@spartan-ng/helm/sheet';

@Component({
	selector: 'spartan-sheet-close-preview',
	imports: [HlmSheetImports, HlmButtonImports, HlmLabelImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<ng-container hlmSheet #sheetRef="hlmSheet" side="right">
			<button id="edit-profile" variant="outline" hlmSheetTrigger hlmBtn>Open</button>
			<hlm-sheet-content *hlmSheetPortal="let ctx">
				<hlm-sheet-header>
					<h3 hlmSheetTitle>Sheet</h3>
				</hlm-sheet-header>
				<div class="grid flex-1 auto-rows-min gap-6 px-4">
					<div class="grid gap-3">
						<label hlmLabel>Close sheet by directive</label>
						<button hlmBtn hlmSheetClose>Close</button>
					</div>
					<div class="grid gap-3">
						<label hlmLabel>Close sheet by reference</label>
						<button hlmBtn (click)="sheetRef.close({})">Close</button>
					</div>
					<div class="grid gap-3">
						<label hlmLabel>Close sheet by viewChild reference</label>
						<button hlmBtn (click)="closeSheet()">Close</button>
					</div>
				</div>
			</hlm-sheet-content>
		</ng-container>
	`,
})
export class SheetClosePreview {
	public readonly viewChildSheetRef = viewChild(BrnSheet);

	closeSheet() {
		this.viewChildSheetRef()?.close({});
	}
}
