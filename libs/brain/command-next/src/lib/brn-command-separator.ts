import { booleanAttribute, Directive, input } from '@angular/core';
import { injectBrnCommand } from './brn-command-token';

@Directive({
	selector: '[brnCommandSeparator]',
	exportAs: 'brnCommandSeparator',
	host: {
		role: 'presentation',
		'[hidden]': '_command.searching() && !alwaysRender()',
	},
})
export class BrnCommandSeparator {
	protected readonly _command = injectBrnCommand('brnCommandSeparator');
	public readonly alwaysRender = input<boolean, unknown>(false, { transform: booleanAttribute });
}
