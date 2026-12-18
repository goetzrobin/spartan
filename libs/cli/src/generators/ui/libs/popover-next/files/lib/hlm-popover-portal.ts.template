import { Directive } from '@angular/core';
import { BrnPopoverPortal } from '@spartan-ng/brain/popover-next';

@Directive({
	selector: '[hlmPopoverPortal]',
	exportAs: 'hlmPopoverPortal',
	hostDirectives: [
		{
			directive: BrnPopoverPortal,
			inputs: [
				'brnPopoverPortalContext: hlmPopoverPortalContext',
				'brnPopoverPortalHandle: hlmPopoverPortalHandle',
				'brnPopoverPortalContainer: hlmPopoverPortalContainer',
			],
		},
	],
})
export class HlmPopoverPortal {}
