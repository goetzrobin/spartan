import { Directive } from '@angular/core';
import { injectBrnToastRoot } from './brn-toast-root';

@Directive({
	selector: '[brnToastTitle],brn-toast-title',
	exportAs: 'brnToastTitle',
	host: {
		'[id]': '_root.baseId() + "-title"',
		'[attr.data-type]': '_root.type()',
	},
})
export class BrnToastTitle {
	protected readonly _root = injectBrnToastRoot('BrnToastTitle');
}

@Directive({
	selector: '[brnToastDescription],brn-toast-description',
	exportAs: 'brnToastDescription',
	host: {
		'[id]': '_root.baseId() + "-description"',
		'[attr.data-type]': '_root.type()',
	},
})
export class BrnToastDescription {
	protected readonly _root = injectBrnToastRoot('BrnToastDescription');
}
