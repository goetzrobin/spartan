import { describe, expect, it } from 'vitest';
import { brnNavigationMenuRefusesClose } from './brn-navigation-menu-refuses-close';

describe('the close reasons a navigation menu does not take', () => {
	it('a menu that floats takes every reason', () => {
		expect(brnNavigationMenuRefusesClose(true)).toEqual([]);
	});

	it('an inline menu refuses what the user does around it', () => {
		expect([...brnNavigationMenuRefusesClose(false)].sort()).toEqual([
			'escape-key',
			'focus-out',
			'outside-press',
			'trigger-focus',
			'trigger-hover',
			'trigger-press',
		]);
	});

	it.each(['none', 'link-press', 'imperative-action'] as const)('an inline menu takes %s', (reason) => {
		expect(brnNavigationMenuRefusesClose(false)).not.toContain(reason);
	});
});
