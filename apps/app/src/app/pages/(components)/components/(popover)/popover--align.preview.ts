import { Component } from '@angular/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmPopoverImports } from '@spartan-ng/helm/popover';

@Component({
	selector: 'spartan-popover-align',
	imports: [HlmPopoverImports, HlmButtonImports],
	template: `
		<div class="flex gap-6">
			<ng-container hlmPopover sideOffset="5" align="start">
				<button hlmPopoverTrigger hlmBtn variant="outline">Start</button>
				<hlm-popover-content class="w-40" *hlmPopoverPortal="let ctx">Aligned to start</hlm-popover-content>
			</ng-container>
			<ng-container hlmPopover sideOffset="5" align="center">
				<button hlmPopoverTrigger hlmBtn variant="outline">Center</button>
				<hlm-popover-content class="w-40" *hlmPopoverPortal="let ctx">Aligned to center</hlm-popover-content>
			</ng-container>
			<ng-container hlmPopover sideOffset="5" align="end">
				<button hlmPopoverTrigger hlmBtn variant="outline">End</button>
				<hlm-popover-content class="w-40" *hlmPopoverPortal="let ctx">Aligned to end</hlm-popover-content>
			</ng-container>
		</div>
	`,
})
export class PopoverAlign {}
