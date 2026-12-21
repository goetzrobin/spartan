import { brnModifiersOf } from './modifier-key';

const NONE = { shiftKey: false, ctrlKey: false, altKey: false, metaKey: false };

describe('brnModifiersOf', () => {
	it('returns no modifiers when none is held', () => {
		expect(brnModifiersOf(NONE)).toEqual([]);
	});

	it('names each held modifier', () => {
		expect(brnModifiersOf({ ...NONE, shiftKey: true })).toEqual(['Shift']);
		expect(brnModifiersOf({ ...NONE, ctrlKey: true })).toEqual(['Control']);
		expect(brnModifiersOf({ ...NONE, altKey: true })).toEqual(['Alt']);
		expect(brnModifiersOf({ ...NONE, metaKey: true })).toEqual(['Meta']);
	});

	it('lists held modifiers in Shift, Control, Alt, Meta order', () => {
		const all = { shiftKey: true, ctrlKey: true, altKey: true, metaKey: true };
		expect(brnModifiersOf(all)).toEqual(['Shift', 'Control', 'Alt', 'Meta']);
		expect(brnModifiersOf({ ...NONE, metaKey: true, shiftKey: true })).toEqual(['Shift', 'Meta']);
	});

	it('reads the flags off a keyboard event', () => {
		const event = new KeyboardEvent('keydown', { key: 'a', ctrlKey: true, altKey: true });
		expect(brnModifiersOf(event)).toEqual(['Control', 'Alt']);
	});
});
