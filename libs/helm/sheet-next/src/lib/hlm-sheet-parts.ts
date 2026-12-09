import { Directive } from '@angular/core';
import { BrnSheetClose, BrnSheetDescription, BrnSheetTitle } from '@spartan-ng/brain/sheet-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmSheetHeader],hlm-sheet-header',
	exportAs: 'hlmSheetHeader',
	host: { 'data-slot': 'sheet-header' },
})
export class HlmSheetHeader {
	constructor() {
		classes(() => 'spartan-sheet-header flex flex-col');
	}
}

@Directive({
	selector: '[hlmSheetFooter],hlm-sheet-footer',
	exportAs: 'hlmSheetFooter',
	host: { 'data-slot': 'sheet-footer' },
})
export class HlmSheetFooter {
	constructor() {
		classes(() => 'spartan-sheet-footer mt-auto flex flex-col');
	}
}

@Directive({
	selector: '[hlmSheetTitle]',
	exportAs: 'hlmSheetTitle',
	hostDirectives: [BrnSheetTitle],
	host: { 'data-slot': 'sheet-title' },
})
export class HlmSheetTitle {
	constructor() {
		classes(() => 'spartan-sheet-title');
	}
}

@Directive({
	selector: '[hlmSheetDescription]',
	exportAs: 'hlmSheetDescription',
	hostDirectives: [BrnSheetDescription],
	host: { 'data-slot': 'sheet-description' },
})
export class HlmSheetDescription {
	constructor() {
		classes(() => 'spartan-sheet-description');
	}
}

@Directive({
	selector: '[hlmSheetClose]',
	exportAs: 'hlmSheetClose',
	hostDirectives: [BrnSheetClose],
	host: { 'data-slot': 'sheet-close' },
})
export class HlmSheetClose {}
