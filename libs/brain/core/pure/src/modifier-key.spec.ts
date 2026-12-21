import { describe, expect, it } from 'vitest';
import { brnModifiersOf } from './modifier-key';

const NONE = { shiftKey: false, ctrlKey: false, altKey: false, metaKey: false };

describe('brnModifiersOf', () => {
	it.each([
		[NONE, []],
		[{ ...NONE, shiftKey: true }, ['Shift']],
		[{ ...NONE, ctrlKey: true }, ['Control']],
		[{ ...NONE, altKey: true }, ['Alt']],
		[{ ...NONE, metaKey: true }, ['Meta']],
		[{ shiftKey: true, ctrlKey: true, altKey: true, metaKey: true }, ['Shift', 'Control', 'Alt', 'Meta']],
	])('names the keys held in %o', (held, expected) => {
		expect(brnModifiersOf(held)).toEqual(expected);
	});
});
