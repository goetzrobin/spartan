import { Directive } from '@angular/core';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmCommandShortcut],hlm-command-shortcut',
	exportAs: 'hlmCommandShortcut',
	host: {
		'data-slot': 'command-shortcut',
	},
})
export class HlmCommandShortcut {
	constructor() {
		classes('spartan-command-shortcut');
	}
}
