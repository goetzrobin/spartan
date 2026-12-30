import { inject } from '@angular/core';
import { BrnSelectStore } from './brn-select-store';

export function injectBrnSelectFilterPart(part: string): BrnSelectStore {
	const store = inject(BrnSelectStore, { optional: true });
	if (!store?.filterable) {
		throw new Error(
			`BrnSelect: ${part} must be placed in a select inside brnSelectFilterProvider. ` +
				'It reads the query and the matching items from that provider, which a plain select does not have. ' +
				'Fix: wrap the element with `brnSelect` in an element with `brnSelectFilterProvider`.',
		);
	}
	return store;
}
