import { ChangeDetectionStrategy, Component } from '@angular/core';
import { BrnDialogImports } from '../../index';

@Component({
	selector: 'brn-dialog-hydration-app',
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<ng-container brnDialog>
			<button brnDialogTrigger id="container-trigger">Open from a container</button>
			<div *brnDialogContent id="container-content">Opened from a container</div>
		</ng-container>
		<div brnDialog>
			<button brnDialogTrigger id="element-trigger">Open from an element</button>
			<div *brnDialogContent id="element-content">Opened from an element</div>
		</div>
	`,
})
export class BrnDialogHydrationApp {}

export const HYDRATION_DOCUMENT =
	'<html><head></head><body><brn-dialog-hydration-app></brn-dialog-hydration-app></body></html>';
