import { Directive } from '@angular/core';
import { BrnPopoverClose, BrnPopoverDescription, BrnPopoverTitle } from '@spartan-ng/brain/popover-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmPopoverHeader],hlm-popover-header',
	exportAs: 'hlmPopoverHeader',
	host: { 'data-slot': 'popover-header' },
})
export class HlmPopoverHeader {
	constructor() {
		classes(() => 'spartan-popover-header');
	}
}

@Directive({
	selector: '[hlmPopoverTitle]',
	exportAs: 'hlmPopoverTitle',
	hostDirectives: [{ directive: BrnPopoverTitle, inputs: ['id'] }],
	host: { 'data-slot': 'popover-title' },
})
export class HlmPopoverTitle {
	constructor() {
		classes(() => 'spartan-popover-title');
	}
}

@Directive({
	selector: '[hlmPopoverDescription]',
	exportAs: 'hlmPopoverDescription',
	hostDirectives: [{ directive: BrnPopoverDescription, inputs: ['id'] }],
	host: { 'data-slot': 'popover-description' },
})
export class HlmPopoverDescription {
	constructor() {
		classes(() => 'spartan-popover-description');
	}
}

@Directive({
	selector: '[hlmPopoverClose]',
	exportAs: 'hlmPopoverClose',
	hostDirectives: [{ directive: BrnPopoverClose, inputs: ['disabled'] }],
	host: { 'data-slot': 'popover-close' },
})
export class HlmPopoverClose {}
