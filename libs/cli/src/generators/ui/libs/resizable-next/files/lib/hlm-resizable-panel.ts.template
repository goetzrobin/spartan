import { Directive } from '@angular/core';
import { BrnResizablePanel } from '@spartan-ng/brain/resizable-next';

@Directive({
	selector: '[hlmResizablePanel],hlm-resizable-panel',
	exportAs: 'hlmResizablePanel',
	hostDirectives: [
		{
			directive: BrnResizablePanel,
			inputs: ['id', 'defaultSize', 'minSize', 'maxSize', 'collapsedSize', 'collapsible'],
			outputs: ['resized'],
		},
	],
	host: {
		'data-slot': 'resizable-panel',
	},
})
export class HlmResizablePanel {}
