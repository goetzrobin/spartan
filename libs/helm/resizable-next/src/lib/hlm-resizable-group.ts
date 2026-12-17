import { Directive } from '@angular/core';
import { BrnResizableGroup } from '@spartan-ng/brain/resizable-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmResizableGroup],hlm-resizable-group',
	exportAs: 'hlmResizableGroup',
	hostDirectives: [
		{
			directive: BrnResizableGroup,
			inputs: [
				'id',
				'orientation',
				'layout',
				'defaultLayout',
				'disabled',
				'disableCursor',
				'keyboardResizeBy',
				'autoSaveId',
				'storage',
				'resizeTargetMinimumSize',
			],
			outputs: ['layoutChange', 'layoutChanged', 'dragStart', 'dragEnd'],
		},
	],
	host: {
		'data-slot': 'resizable-panel-group',
	},
})
export class HlmResizableGroup {
	constructor() {
		classes(() => 'flex h-full w-full data-[orientation=vertical]:flex-col');
	}
}
