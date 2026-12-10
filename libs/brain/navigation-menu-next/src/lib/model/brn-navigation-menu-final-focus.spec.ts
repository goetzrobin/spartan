import { BRN_NAVIGATION_MENU_FINAL_FOCUS_BLOCKED_BY } from './brn-navigation-menu-final-focus';

describe('BRN_NAVIGATION_MENU_FINAL_FOCUS_BLOCKED_BY', () => {
	it('blocks the return of focus for the hover, outside-press and focus-out closes of Base UI, and trigger-focus', () => {
		expect([...BRN_NAVIGATION_MENU_FINAL_FOCUS_BLOCKED_BY].sort()).toEqual([
			'focus-out',
			'outside-press',
			'trigger-focus',
			'trigger-hover',
		]);
	});
});
