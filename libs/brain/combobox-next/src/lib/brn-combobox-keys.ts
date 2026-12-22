import type { BrnModifierKey, BrnTextCaret } from '@spartan-ng/brain/core';
import type { BrnFilterKeyPress } from '@spartan-ng/brain/filter-next';
import type { BrnComboboxItemRef } from './brn-combobox-runner';
import type { BrnComboboxPressResult, BrnComboboxResult } from './model/brn-combobox-model';

export type BrnComboboxTextField = HTMLInputElement | HTMLTextAreaElement;

export function brnComboboxIsTextField(element: unknown): element is BrnComboboxTextField {
	return element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement;
}

const MODIFIERS: readonly (readonly [BrnModifierKey, (event: KeyboardEvent) => boolean])[] = [
	['Shift', (event) => event.shiftKey],
	['Control', (event) => event.ctrlKey],
	['Alt', (event) => event.altKey],
	['Meta', (event) => event.metaKey],
];

function caretOf(input: BrnComboboxTextField): BrnTextCaret {
	return { kind: 'field', start: input.selectionStart, end: input.selectionEnd, length: input.value.length };
}

export function brnComboboxModifiers(event: KeyboardEvent): readonly BrnModifierKey[] {
	return MODIFIERS.filter(([, held]) => held(event)).map(([modifier]) => modifier);
}

export function brnComboboxKeyPress(event: KeyboardEvent, input: BrnComboboxTextField): BrnFilterKeyPress {
	return {
		key: event.key,
		modifiers: brnComboboxModifiers(event),
		composing: event.isComposing || event.keyCode === 229,
		caret: caretOf(input),
	};
}

export function brnComboboxKeyHandled(
	result: Pick<BrnComboboxResult, 'preventDefault' | 'stopPropagation'>,
	event: Event,
): void {
	if (result.preventDefault) event.preventDefault();
	if (result.stopPropagation) event.stopPropagation();
}

export function brnComboboxPressHighlighted(result: BrnComboboxPressResult<BrnComboboxItemRef, Event>): void {
	if (result.request.kind === 'press-highlighted') result.request.key.element.click();
}
