import { type BrnTextCaret, brnModifiersOf } from '@spartan-ng/brain/core';
import type { BrnFilterKeyPress } from '@spartan-ng/brain/filter-next';
import type { BrnComboboxItemRef } from './brn-combobox-runner';
import type { BrnComboboxResult, BrnComboboxStepResult } from './model/brn-combobox-model';

export type BrnComboboxTextField = HTMLInputElement | HTMLTextAreaElement;

export function brnComboboxIsTextField(element: unknown): element is BrnComboboxTextField {
	return element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement;
}

function caretOf(input: BrnComboboxTextField): BrnTextCaret {
	return { kind: 'field', start: input.selectionStart, end: input.selectionEnd, length: input.value.length };
}

export function brnComboboxKeyPress(event: KeyboardEvent, input: BrnComboboxTextField): BrnFilterKeyPress {
	return {
		key: event.key,
		modifiers: brnModifiersOf(event),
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

export function brnComboboxPressHighlighted(result: BrnComboboxStepResult<BrnComboboxItemRef>): void {
	if (result.request.kind === 'press-highlighted') result.request.key.element.click();
}
