import { ChangeDetectionStrategy, Component } from '@angular/core';
import { BrnSheet, BrnSheetContent, BrnSheetTrigger } from '@spartan-ng/brain/sheet';

@Component({
	selector: 'spartan-sheet-parts',
	imports: [BrnSheet, BrnSheetContent, BrnSheetTrigger],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSheet>
			<button brnSheetTrigger>Open</button>
			<div *brnSheetContent="let ctx" class="p-4">Details</div>
		</div>
	`,
})
export class SheetParts {}
