import { inject } from '@angular/core';
import type { BrnMenuFilter } from './brn-menu-filter';
import { BrnMenuStore } from './brn-menu-store';

export function injectBrnMenuFilter(part: string): BrnMenuFilter {
	const filter = inject(BrnMenuStore).filter;
	if (filter === null) {
		throw new Error(
			`BrnMenu: ${part} must be placed in the popup of a menu with brnMenuFilter. ` +
				'It works on the query that filters the items of that menu. ' +
				'Fix: add `brnMenuFilter` to the element with `brnMenu`.',
		);
	}
	return filter;
}
