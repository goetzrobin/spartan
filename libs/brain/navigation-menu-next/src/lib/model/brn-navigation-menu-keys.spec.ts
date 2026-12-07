import {
	brnNavigationMenuContentKey,
	brnNavigationMenuListKey,
	brnNavigationMenuOpenKey,
	brnNavigationMenuTabTarget,
	brnNavigationMenuTarget,
} from './brn-navigation-menu-keys';

describe('navigation menu keys', () => {
	it('a horizontal list moves with the inline arrow keys, mirrored in right-to-left', () => {
		const ltr = { orientation: 'horizontal', rtl: false } as const;
		const rtl = { orientation: 'horizontal', rtl: true } as const;
		expect(brnNavigationMenuListKey('ArrowRight', ltr)).toBe('next');
		expect(brnNavigationMenuListKey('ArrowLeft', ltr)).toBe('previous');
		expect(brnNavigationMenuListKey('ArrowLeft', rtl)).toBe('next');
		expect(brnNavigationMenuListKey('ArrowRight', rtl)).toBe('previous');
		expect(brnNavigationMenuListKey('ArrowDown', ltr)).toBeNull();
		expect(brnNavigationMenuListKey('Home', ltr)).toBe('first');
		expect(brnNavigationMenuListKey('End', rtl)).toBe('last');
	});

	it('a vertical list moves with ArrowDown and ArrowUp', () => {
		const vertical = { orientation: 'vertical', rtl: false } as const;
		expect(brnNavigationMenuListKey('ArrowDown', vertical)).toBe('next');
		expect(brnNavigationMenuListKey('ArrowUp', vertical)).toBe('previous');
		expect(brnNavigationMenuListKey('ArrowRight', vertical)).toBeNull();
	});

	it('content moves with the arrow keys of both axes, the inline ones mirrored in right-to-left', () => {
		expect(brnNavigationMenuContentKey('ArrowDown', false)).toBe('next');
		expect(brnNavigationMenuContentKey('ArrowUp', true)).toBe('previous');
		expect(brnNavigationMenuContentKey('ArrowRight', false)).toBe('next');
		expect(brnNavigationMenuContentKey('ArrowRight', true)).toBe('previous');
		expect(brnNavigationMenuContentKey('Home', false)).toBe('first');
		expect(brnNavigationMenuContentKey('End', false)).toBe('last');
		expect(brnNavigationMenuContentKey('Enter', false)).toBeNull();
	});

	it('the open key is ArrowDown in a horizontal list and the inline forward key in a vertical one', () => {
		expect(brnNavigationMenuOpenKey('ArrowDown', { orientation: 'horizontal', rtl: false })).toBe(true);
		expect(brnNavigationMenuOpenKey('ArrowRight', { orientation: 'horizontal', rtl: false })).toBe(false);
		expect(brnNavigationMenuOpenKey('ArrowRight', { orientation: 'vertical', rtl: false })).toBe(true);
		expect(brnNavigationMenuOpenKey('ArrowLeft', { orientation: 'vertical', rtl: true })).toBe(true);
		expect(brnNavigationMenuOpenKey('ArrowRight', { orientation: 'vertical', rtl: true })).toBe(false);
	});

	it('the target skips disabled stops, stays at the ends without loop and wraps with it', () => {
		expect(brnNavigationMenuTarget([false, true, false], 0, 'next', false)).toBe(2);
		expect(brnNavigationMenuTarget([false, true, false], 2, 'next', false)).toBe(2);
		expect(brnNavigationMenuTarget([false, true, false], 2, 'next', true)).toBe(0);
		expect(brnNavigationMenuTarget([false, false, true], 0, 'previous', true)).toBe(1);
		expect(brnNavigationMenuTarget([true, false, false], 2, 'first', false)).toBe(1);
		expect(brnNavigationMenuTarget([false, false, true], 0, 'last', false)).toBe(1);
	});

	it('Tab enters the panel of the open list entry and leaves it to the next list entry', () => {
		const list = { place: 'list', disabled: false } as const;
		const panel = { place: 'panel', disabled: false } as const;
		const entries = [list, list, list, panel, panel];
		const target = (current: number, shift: boolean, owner: number | null = 0) =>
			brnNavigationMenuTabTarget({ entries, current, owner, shift });
		expect(target(0, false)).toBe(3);
		expect(target(1, false)).toBeNull();
		expect(target(4, false)).toBe(1);
		expect(target(3, false)).toBeNull();
		expect(target(3, true)).toBe(0);
		expect(target(4, true)).toBeNull();
		expect(target(1, true)).toBe(4);
		expect(target(2, true)).toBeNull();
		expect(target(4, false, 2)).toBeNull();
		expect(target(0, false, null)).toBeNull();
		expect(target(-1, false)).toBeNull();
	});

	it('Tab skips disabled panel entries and returns nothing when the panel has none', () => {
		const entries = [
			{ place: 'list', disabled: false },
			{ place: 'list', disabled: false },
			{ place: 'panel', disabled: true },
		] as const;
		expect(brnNavigationMenuTabTarget({ entries, current: 0, owner: 0, shift: false })).toBeNull();
		expect(brnNavigationMenuTabTarget({ entries, current: 1, owner: 0, shift: true })).toBeNull();
	});
});
