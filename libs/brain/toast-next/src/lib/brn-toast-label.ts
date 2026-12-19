import { DestroyRef, Directive, inject } from '@angular/core';
import { injectBrnToastRoot } from './brn-toast-root';
import type { BrnToastLabelPart } from './model/brn-toast-labels';

function registerLabelPart(part: BrnToastLabelPart, name: string): void {
	const root = injectBrnToastRoot(name);
	root.labelPartChanged({ type: 'part-mounted', part });
	inject(DestroyRef).onDestroy(() => {
		root.labelPartChanged({ type: 'part-unmounted', part });
	});
}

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

	constructor() {
		registerLabelPart('title', 'BrnToastTitle');
	}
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

	constructor() {
		registerLabelPart('description', 'BrnToastDescription');
	}
}
