import { Directive } from '@angular/core';
import { BrnDialogClose, BrnDialogDescription, BrnDialogTitle } from '@spartan-ng/brain/dialog-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmDialogHeader],hlm-dialog-header',
	exportAs: 'hlmDialogHeader',
	host: { 'data-slot': 'dialog-header' },
})
export class HlmDialogHeader {
	constructor() {
		classes(() => 'spartan-dialog-header flex flex-col');
	}
}

@Directive({
	selector: '[hlmDialogFooter],hlm-dialog-footer',
	exportAs: 'hlmDialogFooter',
	host: { 'data-slot': 'dialog-footer' },
})
export class HlmDialogFooter {
	constructor() {
		classes(() => 'spartan-dialog-footer flex flex-col-reverse gap-2 sm:flex-row sm:justify-end');
	}
}

@Directive({
	selector: '[hlmDialogTitle]',
	exportAs: 'hlmDialogTitle',
	hostDirectives: [BrnDialogTitle],
	host: { 'data-slot': 'dialog-title' },
})
export class HlmDialogTitle {
	constructor() {
		classes(() => 'spartan-dialog-title');
	}
}

@Directive({
	selector: '[hlmDialogDescription]',
	exportAs: 'hlmDialogDescription',
	hostDirectives: [BrnDialogDescription],
	host: { 'data-slot': 'dialog-description' },
})
export class HlmDialogDescription {
	constructor() {
		classes(() => 'spartan-dialog-description');
	}
}

@Directive({
	selector: '[hlmDialogClose]',
	exportAs: 'hlmDialogClose',
	hostDirectives: [BrnDialogClose],
	host: { 'data-slot': 'dialog-close' },
})
export class HlmDialogClose {}
