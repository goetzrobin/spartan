import type { BrnPressPolicies } from '@spartan-ng/brain/core';
import { brnRegisteredPressPolicy } from './brn-overlay-press-policy';
import { brnDefaultContext } from './brn-popover-context';
import {
	type BrnNamedOutsidePress,
	type BrnOutsidePressSetting,
	brnConfiguredModal,
} from './brn-popover-outside-press';
import { brnModality } from './brn-popover-steps';

const split: BrnPressPolicies = { mouse: 'sloppy', touch: 'intentional' };

const rows: readonly [BrnOutsidePressSetting, BrnNamedOutsidePress, boolean, BrnPressPolicies][] = [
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

describe('the modal setting a policy is asked with', () => {
	it.each([true, false])('is the setting the overlay opened with, with a close part: %s', (closePart) => {
		for (const modal of [true, false, 'trap-focus'] as const) {
			const modality = brnModality({ ...brnDefaultContext(false), modal, closePart }, 'engine');
			expect(brnConfiguredModal(modality)).toBe(modal);
		}
	});
});
