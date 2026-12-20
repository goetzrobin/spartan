import type { BrnModifierKey, BrnTextCaret } from '@spartan-ng/brain/core';
import type { BrnFilterKeyPress } from '@spartan-ng/brain/filter-next';
import type { BrnComboboxResult } from './model/brn-combobox-model';

const MODIFIERS: readonly (readonly [BrnModifierKey, (event: KeyboardEvent) => boolean])[] = [
	['Shift', (event) => event.shiftKey],
	['Control', (event) => event.ctrlKey],
	['Alt', (event) => event.altKey],
	['Meta', (event) => event.metaKey],
];

function caretOf(input: HTMLInputElement): BrnTextCaret {
	return { kind: 'field', start: input.selectionStart, end: input.selectionEnd, length: input.value.length };
}

export function brnComboboxModifiers(event: KeyboardEvent): readonly BrnModifierKey[] {
	return MODIFIERS.filter(([, held]) => held(event)).map(([modifier]) => modifier);
}

export function brnComboboxKeyPress(event: KeyboardEvent, input: HTMLInputElement): BrnFilterKeyPress {
	return {
		key: event.key,
		modifiers: brnComboboxModifiers(event),
		composing: event.isComposing || event.keyCode === 229,
		caret: caretOf(input),
	};
}

export function brnComboboxKeyHandled(result: BrnComboboxResult, event: Event): void {
	if (result.preventDefault) event.preventDefault();
	if (result.stopPropagation) event.stopPropagation();
}
