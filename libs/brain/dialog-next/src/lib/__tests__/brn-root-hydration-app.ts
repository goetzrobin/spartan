import { ChangeDetectionStrategy, Component } from '@angular/core';
import { BrnPopoverImports } from '@spartan-ng/brain/popover-next';
import { BrnDialogImports } from '../../index';

@Component({
	selector: 'brn-root-hydration-app',
	imports: [BrnDialogImports, BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<ng-container brnPopover>
			<button brnPopoverTrigger id="popover-container-trigger">Popover on a container</button>
			<div brnPopoverContent *brnPopoverPortal id="popover-container-content">Popover opened</div>
		</ng-container>
		<span brnPopover>
			<button brnPopoverTrigger id="popover-span-trigger">Popover on a span</button>
			<div brnPopoverContent *brnPopoverPortal id="popover-span-content">Popover opened</div>
		</span>
		<ng-container brnDialog>
			<button brnDialogTrigger id="dialog-container-trigger">Dialog on a container</button>
			<div brnDialogContent *brnDialogPortal id="dialog-container-content">Dialog opened</div>
		</ng-container>
		<span brnDialog>
			<button brnDialogTrigger id="dialog-span-trigger">Dialog on a span</button>
			<div brnDialogContent *brnDialogPortal id="dialog-span-content">Dialog opened</div>
		</span>
	`,
})
export class BrnRootHydrationApp {}

export const HYDRATION_DOCUMENT =
	'<html><head></head><body><brn-root-hydration-app></brn-root-hydration-app></body></html>';
