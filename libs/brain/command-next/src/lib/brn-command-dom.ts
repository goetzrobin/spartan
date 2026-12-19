import type { BrnModifierKey } from '@spartan-ng/brain/core';
import type { BrnCommandKeyPress } from './model/brn-command-model';

const IME_KEY_CODE = 229;

function modifiersOf(event: KeyboardEvent): readonly BrnModifierKey[] {
	const held: readonly (readonly [BrnModifierKey, boolean])[] = [
		['Shift', event.shiftKey],
		['Control', event.ctrlKey],
		['Alt', event.altKey],
		['Meta', event.metaKey],
	];
	return held.flatMap(([modifier, down]) => (down ? [modifier] : []));
}

export function brnCommandKeyPressOf(event: KeyboardEvent): BrnCommandKeyPress {
	return {
		key: event.key,
		modifiers: modifiersOf(event),
		composing: event.isComposing || event.keyCode === IME_KEY_CODE,
	};
}

export function brnCommandTextOf(element: HTMLElement): string | null {
	const text = element.textContent.trim();
	return text === '' ? null : text;
}
