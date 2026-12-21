import { brnModifiersOf } from '@spartan-ng/brain/core';
import type { BrnCommandKeyPress } from './model/brn-command-model';

const IME_KEY_CODE = 229;

export function brnCommandKeyPressOf(event: KeyboardEvent): BrnCommandKeyPress {
	return {
		key: event.key,
		modifiers: brnModifiersOf(event),
		composing: event.isComposing || event.keyCode === IME_KEY_CODE,
	};
}

export function brnCommandTextOf(element: HTMLElement): string | null {
	const text = element.textContent.trim();
	return text === '' ? null : text;
}
