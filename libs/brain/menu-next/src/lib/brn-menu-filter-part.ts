import { inject } from '@angular/core';
import type { BrnMenuFilterProvider } from './brn-menu-filter-provider';
import { BrnMenuStore } from './brn-menu-store';

export function injectBrnMenuFilter(part: string): BrnMenuFilterProvider {
	const filter = inject(BrnMenuStore).filter;
	if (filter === null) {
		throw new Error(
			`BrnMenu: ${part} must be placed in the popup of a menu with brnMenuFilterProvider. ` +
				'It works on the query that filters the items of that menu. ' +
				'Fix: add `brnMenuFilterProvider` to the element with `brnMenu`.',
		);
	}
	return filter;
}
