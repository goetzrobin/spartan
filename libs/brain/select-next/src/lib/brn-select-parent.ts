import { inject } from '@angular/core';
import { BrnSelectStore } from './brn-select-store';

export function injectBrnSelectStore(part: string): BrnSelectStore {
	const store = inject(BrnSelectStore, { optional: true });
	if (store === null) {
		throw new Error(
			`BrnSelect: ${part} must be placed inside an element with brnSelect. ` +
				'It reads its state from that element. ' +
				`Fix: wrap ${part} in an element with \`brnSelect\`.`,
		);
	}
	return store;
}
