import type { BrnModifierKey } from '@spartan-ng/brain/core';
import type { BrnSelectItemRef } from './brn-select-runner';
import type { BrnSelectKeyPress, BrnSelectKeyTarget, BrnSelectResult } from './model/brn-select-model';

const MODIFIERS: readonly (readonly [BrnModifierKey, (event: KeyboardEvent) => boolean])[] = [
	['Shift', (event) => event.shiftKey],
	['Control', (event) => event.ctrlKey],
	['Alt', (event) => event.altKey],
	['Meta', (event) => event.metaKey],
];

export function brnSelectKeyPress(
	event: KeyboardEvent,
	on: BrnSelectKeyTarget<BrnSelectItemRef>,
): BrnSelectKeyPress<BrnSelectItemRef> {
	return {
		on,
		key: event.key,
		modifiers: MODIFIERS.filter(([, held]) => held(event)).map(([modifier]) => modifier),
		composing: event.isComposing || event.keyCode === 229,
		at: event.timeStamp,
	};
}

export function brnSelectKeyHandled(result: BrnSelectResult, event: KeyboardEvent): void {
	if (result.handled) event.preventDefault();
	if (result.stops) event.stopPropagation();
}
