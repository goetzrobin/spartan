import { Directive } from '@angular/core';
import { BrnPopoverTrigger } from '@spartan-ng/brain/popover-next';

@Directive({
	selector: '[hlmPopoverTrigger]',
	exportAs: 'hlmPopoverTrigger',
	hostDirectives: [
		{
			directive: BrnPopoverTrigger,
			inputs: ['id', 'disabled', 'openOnHover', 'delay', 'closeDelay', 'handle', 'payload'],
		},
	],
	host: { 'data-slot': 'popover-trigger' },
})
export class HlmPopoverTrigger {}
