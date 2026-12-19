import { Directive } from '@angular/core';
import { injectBrnToastProvider } from './brn-toast-provider';
import { injectBrnToastRoot } from './brn-toast-root';
import type { BrnToastCloseFocus } from './model/brn-toast-model';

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
		'[attr.aria-hidden]': '_root.closeHidden() ? "true" : null',
		'(click)': '_root.close()',
		'(focus)': '_focusChanged("focused")',
		'(blur)': '_focusChanged("unfocused")',
	},
})
export class BrnToastClose {
	protected readonly _root = injectBrnToastRoot('BrnToastClose');
	private readonly _provider = injectBrnToastProvider('BrnToastClose');

	protected _focusChanged(focus: BrnToastCloseFocus): void {
		this._provider.send({ type: 'close-focus-changed', id: this._root.id(), focus });
	}
}
