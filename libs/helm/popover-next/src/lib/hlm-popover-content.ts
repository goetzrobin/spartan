import { Directive } from '@angular/core';
import { BrnPopoverContent } from '@spartan-ng/brain/popover-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmPopoverContent],hlm-popover-content',
	exportAs: 'hlmPopoverContent',
	hostDirectives: [BrnPopoverContent],
	host: { 'data-slot': 'popover-content' },
})
export class HlmPopoverContent {
	constructor() {
		classes(
			() =>
				'spartan-popover-content relative z-50 flex w-72 origin-(--transform-origin) flex-col outline-none data-anchor-hidden:invisible data-anchor-hidden:transition-none data-anchor-hidden:**:transition-none',
		);
	}
}
