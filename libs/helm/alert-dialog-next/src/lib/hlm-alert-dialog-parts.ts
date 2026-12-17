import { Directive, input } from '@angular/core';
import {
	BrnAlertDialogClose,
	BrnAlertDialogDescription,
	BrnAlertDialogTitle,
} from '@spartan-ng/brain/alert-dialog-next';
import type { BrnNativeButtonType } from '@spartan-ng/brain/core';
import { HlmButton, provideBrnButtonConfig } from '@spartan-ng/helm/button';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmAlertDialogHeader],hlm-alert-dialog-header',
	exportAs: 'hlmAlertDialogHeader',
	host: { 'data-slot': 'alert-dialog-header' },
})
export class HlmAlertDialogHeader {
	constructor() {
		classes(() => 'spartan-alert-dialog-header');
	}
}

@Directive({
	selector: '[hlmAlertDialogFooter],hlm-alert-dialog-footer',
	exportAs: 'hlmAlertDialogFooter',
	host: { 'data-slot': 'alert-dialog-footer' },
})
export class HlmAlertDialogFooter {
	constructor() {
		classes(
			() =>
				'spartan-alert-dialog-footer flex flex-col-reverse gap-2 group-data-[size=sm]/alert-dialog-content:grid group-data-[size=sm]/alert-dialog-content:grid-cols-2 sm:flex-row sm:justify-end',
		);
	}
}

@Directive({
	selector: '[hlmAlertDialogMedia],hlm-alert-dialog-media',
	exportAs: 'hlmAlertDialogMedia',
	host: { 'data-slot': 'alert-dialog-media' },
})
export class HlmAlertDialogMedia {
	constructor() {
		classes(() => 'spartan-alert-dialog-media');
	}
}

@Directive({
	selector: '[hlmAlertDialogTitle]',
	exportAs: 'hlmAlertDialogTitle',
	hostDirectives: [BrnAlertDialogTitle],
	host: { 'data-slot': 'alert-dialog-title' },
})
export class HlmAlertDialogTitle {
	constructor() {
		classes(() => 'spartan-alert-dialog-title');
	}
}

@Directive({
	selector: '[hlmAlertDialogDescription]',
	exportAs: 'hlmAlertDialogDescription',
	hostDirectives: [BrnAlertDialogDescription],
	host: { 'data-slot': 'alert-dialog-description' },
})
export class HlmAlertDialogDescription {
	constructor() {
		classes(() => 'spartan-alert-dialog-description');
	}
}

@Directive({
	selector: 'button[hlmAlertDialogAction]',
	exportAs: 'hlmAlertDialogAction',
	hostDirectives: [{ directive: HlmButton, inputs: ['variant', 'size'] }],
	host: { 'data-slot': 'alert-dialog-action', '[type]': 'type()' },
})
export class HlmAlertDialogAction {
	public readonly type = input<BrnNativeButtonType>('button');
}

@Directive({
	selector: 'button[hlmAlertDialogCancel]',
	exportAs: 'hlmAlertDialogCancel',
	providers: [provideBrnButtonConfig({ variant: 'outline' })],
	hostDirectives: [BrnAlertDialogClose, { directive: HlmButton, inputs: ['variant', 'size'] }],
	host: { 'data-slot': 'alert-dialog-cancel', '[type]': 'type()' },
})
export class HlmAlertDialogCancel {
	public readonly type = input<BrnNativeButtonType>('button');
}
