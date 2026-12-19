import { Directive } from '@angular/core';
import { injectBrnCommand } from './brn-command-token';

@Directive({
	selector: '[brnCommandEmpty]',
	exportAs: 'brnCommandEmpty',
	host: {
		role: 'presentation',
		'[hidden]': '!_command.empty()',
	},
})
export class BrnCommandEmpty {
	protected readonly _command = injectBrnCommand('brnCommandEmpty');
}
