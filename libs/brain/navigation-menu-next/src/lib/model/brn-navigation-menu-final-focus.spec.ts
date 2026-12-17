import { BRN_NAVIGATION_MENU_FINAL_FOCUS } from './brn-navigation-menu-final-focus';

describe('BRN_NAVIGATION_MENU_FINAL_FOCUS', () => {
	it('blocks the return of focus for the hover, outside-press and focus-out closes of Base UI, and trigger-focus', () => {
		if (BRN_NAVIGATION_MENU_FINAL_FOCUS.kind !== 'trigger') throw new Error('expected a trigger final focus');
		expect([...BRN_NAVIGATION_MENU_FINAL_FOCUS.blockedBy].sort()).toEqual([
			'focus-out',
			'outside-press',
			'trigger-focus',
			'trigger-hover',
		]);
	});

	it('returns focus only when it is lost', () => {
		expect(BRN_NAVIGATION_MENU_FINAL_FOCUS).toMatchObject({ kind: 'trigger', when: 'lost' });
	});
});
