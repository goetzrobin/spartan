import { ChangeDetectionStrategy, Component } from '@angular/core';
import { BrnPopoverImports } from '../../index';

@Component({
	selector: 'brn-popover-hydration-app',
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<ng-container brnPopover>
			<button brnPopoverTrigger id="container-trigger">Open from a container</button>
			<div *brnPopoverContent id="container-content">Opened from a container</div>
		</ng-container>
		<div brnPopover>
			<button brnPopoverTrigger id="element-trigger">Open from an element</button>
			<div *brnPopoverContent id="element-content">Opened from an element</div>
		</div>
	`,
})
export class BrnPopoverHydrationApp {}

export const HYDRATION_DOCUMENT =
	'<html><head></head><body><brn-popover-hydration-app></brn-popover-hydration-app></body></html>';
