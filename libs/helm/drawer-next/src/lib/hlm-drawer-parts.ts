import { Directive } from '@angular/core';
import { BrnDrawerClose, BrnDrawerDescription, BrnDrawerTitle } from '@spartan-ng/brain/drawer-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmDrawerHeader],hlm-drawer-header',
	exportAs: 'hlmDrawerHeader',
	host: { 'data-slot': 'drawer-header' },
})
export class HlmDrawerHeader {
	constructor() {
		classes(
			() => 'spartan-drawer-header-base flex shrink-0 flex-col group-data-[swipe-axis=y]/drawer-popup:text-center',
		);
	}
}

@Directive({
	selector: '[hlmDrawerFooter],hlm-drawer-footer',
	exportAs: 'hlmDrawerFooter',
	host: { 'data-slot': 'drawer-footer' },
})
export class HlmDrawerFooter {
	constructor() {
		classes(() => 'spartan-drawer-footer-base mt-auto flex shrink-0 flex-col');
	}
}

@Directive({
	selector: '[hlmDrawerTitle]',
	exportAs: 'hlmDrawerTitle',
	hostDirectives: [BrnDrawerTitle],
	host: { 'data-slot': 'drawer-title' },
})
export class HlmDrawerTitle {
	constructor() {
		classes(() => 'spartan-drawer-title');
	}
}

@Directive({
	selector: '[hlmDrawerDescription]',
	exportAs: 'hlmDrawerDescription',
	hostDirectives: [BrnDrawerDescription],
	host: { 'data-slot': 'drawer-description' },
})
export class HlmDrawerDescription {
	constructor() {
		classes(() => 'spartan-drawer-description text-balance');
	}
}

@Directive({
	selector: '[hlmDrawerClose]',
	exportAs: 'hlmDrawerClose',
	hostDirectives: [BrnDrawerClose],
	host: { 'data-slot': 'drawer-close' },
})
export class HlmDrawerClose {}
