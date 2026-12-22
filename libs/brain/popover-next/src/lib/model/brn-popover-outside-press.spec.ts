import type { BrnPressPolicies } from '@spartan-ng/brain/core';
import { brnRegisteredPressPolicy } from './brn-overlay-press-policy';
import type { BrnComponentOutsidePress, BrnOutsidePressSetting } from './brn-popover-outside-press';

const split: BrnPressPolicies = { mouse: 'sloppy', touch: 'intentional' };

const rows: readonly [BrnOutsidePressSetting, BrnComponentOutsidePress, boolean, BrnPressPolicies][] = [
	['component', 'by-backdrop', false, { mouse: 'intentional', touch: 'sloppy' }],
	['component', 'by-backdrop', true, { mouse: 'intentional', touch: 'intentional' }],
	['component', split, false, split],
	['component', split, true, split],
	['intentional', split, false, { mouse: 'intentional', touch: 'intentional' }],
	['sloppy', 'by-backdrop', true, { mouse: 'sloppy', touch: 'sloppy' }],
	[split, 'by-backdrop', true, split],
];

describe('the outside press policy of an overlay', () => {
	it.each(rows)('setting %j over component %j, with a backdrop: %s', (setting, component, backdrop, policies) => {
		expect(brnRegisteredPressPolicy(setting, component, backdrop ? 'backdrop' : 'none')).toEqual(policies);
	});
});
