import { Directive } from '@angular/core';
import { injectBrnToastRoot } from './brn-toast-root';

@Directive({
	selector: 'button[brnToastAction]',
	exportAs: 'brnToastAction',
	host: {
		type: 'button',
		'[attr.data-type]': '_root.type()',
	},
})
export class BrnToastAction {
	protected readonly _root = injectBrnToastRoot('BrnToastAction');
}

@Directive({
	selector: 'button[brnToastClose]',
	exportAs: 'brnToastClose',
	host: {
		type: 'button',
		'[attr.data-type]': '_root.type()',
		'[attr.aria-hidden]': '_root.expanded() ? null : "true"',
		'(click)': '_root.close()',
	},
})
export class BrnToastClose {
	protected readonly _root = injectBrnToastRoot('BrnToastClose');
}
