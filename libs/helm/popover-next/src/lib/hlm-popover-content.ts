import { Directive } from '@angular/core';
import { BrnPopoverPopup, provideBrnPopoverPositionerClass } from '@spartan-ng/brain/popover-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmPopoverContent],hlm-popover-content',
	exportAs: 'hlmPopoverContent',
	providers: [
		provideBrnPopoverPositionerClass(
			'z-50 data-anchor-hidden:invisible data-anchor-hidden:transition-none data-anchor-hidden:**:transition-none',
		),
	],
	hostDirectives: [
		{ directive: BrnPopoverPopup, inputs: ['id', 'aria-describedby', 'positionerClass', 'initialFocus'] },
	],
	host: { 'data-slot': 'popover-content' },
})
export class HlmPopoverContent {
	constructor() {
		classes(() => [
			'spartan-popover-content spartan-popover-content-logical z-50 w-72 origin-(--transform-origin)',
			'spartan-popover-content flex flex-col outline-none',
		]);
	}
}
