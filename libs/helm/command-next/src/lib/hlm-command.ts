import { Directive } from '@angular/core';
import { BrnCommand } from '@spartan-ng/brain/command-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmCommand],hlm-command',
	exportAs: 'hlmCommand',
	hostDirectives: [
		{
			directive: BrnCommand,
			inputs: ['id', 'search', 'value', 'filter', 'score', 'normalizeQuery', 'loop', 'vimBindings', 'disabled'],
			outputs: ['searchChange', 'searchChangeDetails', 'valueChange', 'valueChangeDetails'],
		},
	],
	host: { 'data-slot': 'command' },
})
export class HlmCommand {
	constructor() {
		classes(() => 'spartan-command flex size-full flex-col overflow-hidden');
	}
}
