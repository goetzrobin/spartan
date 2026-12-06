import { brnMenubarMenuAction, brnMenubarTarget, brnMenubarTriggerAction } from './brn-menubar-keys';

describe('menubar keys', () => {
	const horizontal = { orientation: 'horizontal', rtl: false } as const;
	const vertical = { orientation: 'vertical', rtl: false } as const;

	it('moves along a horizontal bar with the inline arrows and opens with the vertical ones', () => {
		expect(brnMenubarTriggerAction('ArrowRight', horizontal)).toBe('next');
		expect(brnMenubarTriggerAction('ArrowLeft', horizontal)).toBe('previous');
		expect(brnMenubarTriggerAction('ArrowDown', horizontal)).toBe('open-first');
		expect(brnMenubarTriggerAction('ArrowUp', horizontal)).toBe('open-last');
		expect(brnMenubarTriggerAction('Home', horizontal)).toBe('first');
		expect(brnMenubarTriggerAction('End', horizontal)).toBe('last');
		expect(brnMenubarTriggerAction('a', horizontal)).toBeNull();
	});

	it('swaps the inline arrows of a horizontal bar when it reads right to left', () => {
		const rtl = { orientation: 'horizontal', rtl: true } as const;
		expect(brnMenubarTriggerAction('ArrowLeft', rtl)).toBe('next');
		expect(brnMenubarTriggerAction('ArrowRight', rtl)).toBe('previous');
		expect(brnMenubarMenuAction('ArrowLeft', rtl)).toBe('next');
		expect(brnMenubarMenuAction('ArrowRight', rtl)).toBe('previous');
	});

	it('moves along a vertical bar with the vertical arrows and opens only towards the menu', () => {
		expect(brnMenubarTriggerAction('ArrowDown', vertical)).toBe('next');
		expect(brnMenubarTriggerAction('ArrowUp', vertical)).toBe('previous');
		expect(brnMenubarTriggerAction('ArrowRight', vertical)).toBe('open-first');
		expect(brnMenubarTriggerAction('ArrowLeft', vertical)).toBeNull();
		expect(brnMenubarTriggerAction('ArrowLeft', { orientation: 'vertical', rtl: true })).toBe('open-first');
		expect(brnMenubarTriggerAction('ArrowRight', { orientation: 'vertical', rtl: true })).toBeNull();
	});

	it('takes the keys a menu leaves over: neighbours for a horizontal bar, close for a vertical one', () => {
		expect(brnMenubarMenuAction('ArrowRight', horizontal)).toBe('next');
		expect(brnMenubarMenuAction('ArrowLeft', horizontal)).toBe('previous');
		expect(brnMenubarMenuAction('ArrowDown', horizontal)).toBeNull();
		expect(brnMenubarMenuAction('ArrowLeft', vertical)).toBe('close');
		expect(brnMenubarMenuAction('ArrowRight', vertical)).toBeNull();
		expect(brnMenubarMenuAction('ArrowRight', { orientation: 'vertical', rtl: true })).toBe('close');
	});

	it('finds the next enabled trigger, skipping disabled ones, looping or stopping at the ends', () => {
		const none = [false, false, false];
		expect(brnMenubarTarget(none, 0, 'next', true)).toBe(1);
		expect(brnMenubarTarget(none, 2, 'next', true)).toBe(0);
		expect(brnMenubarTarget(none, 2, 'next', false)).toBe(2);
		expect(brnMenubarTarget(none, 0, 'previous', true)).toBe(2);
		expect(brnMenubarTarget(none, 0, 'previous', false)).toBe(0);
		expect(brnMenubarTarget([false, true, false], 0, 'next', true)).toBe(2);
		expect(brnMenubarTarget([false, true, true], 0, 'next', false)).toBe(0);
		expect(brnMenubarTarget([true, false, true], 1, 'next', true)).toBe(1);
		expect(brnMenubarTarget([true, false, false], 2, 'first', true)).toBe(1);
		expect(brnMenubarTarget([false, false, true], 0, 'last', true)).toBe(1);
		expect(brnMenubarTarget([true, true], 0, 'next', true)).toBe(-1);
		expect(brnMenubarTarget([], -1, 'first', true)).toBe(-1);
	});
});
