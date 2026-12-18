import { ChangeDetectionStrategy, Component } from '@angular/core';
import { BrnSheet, BrnSheetPopup, BrnSheetPortal, BrnSheetTrigger } from '@spartan-ng/brain/sheet-next';

@Component({
	selector: 'spartan-sheet-parts',
	imports: [BrnSheet, BrnSheetPopup, BrnSheetPortal, BrnSheetTrigger],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSheet>
			<button brnSheetTrigger>Open</button>
			<div brnSheetPopup side="top" *brnSheetPortal="let ctx" class="p-4">Details</div>
		</div>
	`,
})
export class SheetParts {}
