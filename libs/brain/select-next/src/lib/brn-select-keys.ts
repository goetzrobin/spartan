import { brnModifiersOf } from '@spartan-ng/brain/core';
import type { BrnSelectItemRef } from './brn-select-runner';
import type { BrnSelectKeyPress, BrnSelectKeyTarget, BrnSelectResult } from './model/brn-select-model';

export function brnSelectKeyPress(
	event: KeyboardEvent,
	on: BrnSelectKeyTarget<BrnSelectItemRef>,
): BrnSelectKeyPress<BrnSelectItemRef> {
	return {
		on,
		key: event.key,
		modifiers: brnModifiersOf(event),
		at: event.timeStamp,
	};
}

export function brnSelectKeyHandled(result: BrnSelectResult, event: KeyboardEvent): void {
	if (result.handled) event.preventDefault();
	if (result.stops) event.stopPropagation();
}
