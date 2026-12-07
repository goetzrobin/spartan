import { brnMenuTypingInMenu } from './brn-menu-hover';

describe('brnMenuTypingInMenu', () => {
	it('is typing in a text field, a textarea or editable content of the menu', () => {
		expect(brnMenuTypingInMenu({ kind: 'input', type: 'text' })).toBe(true);
		expect(brnMenuTypingInMenu({ kind: 'input', type: 'search' })).toBe(true);
		expect(brnMenuTypingInMenu({ kind: 'textarea' })).toBe(true);
		expect(brnMenuTypingInMenu({ kind: 'editable' })).toBe(true);
	});

	it('is not typing in a control of the menu that takes no text', () => {
		expect(brnMenuTypingInMenu({ kind: 'input', type: 'checkbox' })).toBe(false);
		expect(brnMenuTypingInMenu({ kind: 'input', type: 'range' })).toBe(false);
		expect(brnMenuTypingInMenu({ kind: 'other' })).toBe(false);
	});

	it('is not typing in a field outside the menu', () => {
		expect(brnMenuTypingInMenu({ kind: 'outside-menu' })).toBe(false);
	});
});
