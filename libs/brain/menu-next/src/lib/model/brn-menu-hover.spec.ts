import { brnMenuTextEntryFocused } from './brn-menu-hover';

describe('brnMenuTextEntryFocused', () => {
	it('is typing in a text field, a textarea or editable content of the menu', () => {
		expect(brnMenuTextEntryFocused({ kind: 'input', type: 'text' })).toBe(true);
		expect(brnMenuTextEntryFocused({ kind: 'input', type: 'search' })).toBe(true);
		expect(brnMenuTextEntryFocused({ kind: 'textarea' })).toBe(true);
		expect(brnMenuTextEntryFocused({ kind: 'editable' })).toBe(true);
	});

	it('is not typing in a control of the menu that takes no text', () => {
		expect(brnMenuTextEntryFocused({ kind: 'input', type: 'checkbox' })).toBe(false);
		expect(brnMenuTextEntryFocused({ kind: 'input', type: 'range' })).toBe(false);
		expect(brnMenuTextEntryFocused({ kind: 'other' })).toBe(false);
	});

	it('is not typing in a field outside the menu', () => {
		expect(brnMenuTextEntryFocused({ kind: 'outside-menu' })).toBe(false);
	});
});
