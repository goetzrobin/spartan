import { type BrnSubmenuTriggerKeyContext, brnSubmenuTriggerKey } from './brn-menu-navigation';

const vertical: BrnSubmenuTriggerKeyContext = {
	orientation: 'vertical',
	parentOrientation: null,
	rtl: false,
	closesFilteredSubmenu: null,
};

describe('the key of a submenu trigger', () => {
	it('opens its submenu with the open key of its menu', () => {
		expect(brnSubmenuTriggerKey('ArrowRight', vertical)).toBe('open');
		expect(brnSubmenuTriggerKey('ArrowLeft', { ...vertical, rtl: true })).toBe('open');
	});

	it('leaves the other keys to its menu', () => {
		expect(brnSubmenuTriggerKey('ArrowLeft', vertical)).toBeNull();
		expect(brnSubmenuTriggerKey('ArrowDown', vertical)).toBeNull();
		expect(brnSubmenuTriggerKey('a', vertical)).toBeNull();
	});

	it('closes an open filterable submenu with its close key', () => {
		expect(brnSubmenuTriggerKey('ArrowLeft', { ...vertical, closesFilteredSubmenu: 'vertical' })).toBe('close');
	});

	it('closes nothing when its submenu is not an open filterable one', () => {
		expect(brnSubmenuTriggerKey('ArrowLeft', { ...vertical, closesFilteredSubmenu: null })).toBeNull();
	});
});
