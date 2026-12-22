import type { BrnPressPolicies } from '@spartan-ng/brain/core';
import { brnOpenPressPolicy, brnRegisteredPressPolicy } from './brn-overlay-press-policy';
import { brnDefaultContext } from './brn-popover-context';
import {
	type BrnNamedOutsidePress,
	type BrnOutsidePressScene,
	type BrnOutsidePressSetting,
	brnConfiguredModal,
} from './brn-popover-outside-press';
import { brnModality } from './brn-popover-steps';
import { initialBrnPopoverState, nextBrnPopoverState } from './brn-popover-transition';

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

	it.each([true, false, 'trap-focus'] as const)('stays %s while the overlay is open, whatever changes', (modal) => {
		for (const closePart of [true, false]) {
			for (const later of [true, false, 'trap-focus'] as const) {
				const opened = { ...brnDefaultContext(false), modal, closePart };
				const changed = { ...opened, modal: later, closePart: !closePart };
				let state = nextBrnPopoverState(
					initialBrnPopoverState(false, opened),
					{ type: 'program-open', trigger: null },
					opened,
				).state;
				for (const event of [
					{ type: 'close-parts-changed' },
					{ type: 'behavior-placement-changed', owned: true },
					{ type: 'behavior-placement-changed', owned: false },
				] as const) {
					state = nextBrnPopoverState(state, event, changed).state;
					expect(state.kind === 'open' && brnConfiguredModal(state.modality)).toBe(modal);
				}
				expect(state.kind).toBe('open');
			}
		}
	});
});

describe('the policy an overlay takes an outside press with', () => {
	it.each([true, false, 'trap-focus'] as const)('is asked only while the overlay is open, with modal %s', (modal) => {
		const context = { ...brnDefaultContext(false), modal };
		const closed = initialBrnPopoverState(false, context);
		const open = nextBrnPopoverState(closed, { type: 'program-open', trigger: null }, context).state;
		for (const cover of ['none', 'backdrop'] as const) {
			const scenes: BrnOutsidePressScene[] = [];
			const outsidePress = (scene: BrnOutsidePressScene): BrnNamedOutsidePress => {
				scenes.push(scene);
				return split;
			};
			const policyIn = (state: typeof open, setting: BrnOutsidePressSetting) =>
				brnOpenPressPolicy({ state: () => state, outsidePress: () => setting, behavior: { outsidePress } }, cover);
			expect(policyIn(closed, 'sloppy')).toBeNull();
			expect(scenes).toEqual([]);
			expect(policyIn(open, 'component')).toEqual(split);
			expect(policyIn(open, 'sloppy')).toEqual({ mouse: 'sloppy', touch: 'sloppy' });
			expect(scenes).toEqual([
				{ modal, cover },
				{ modal, cover },
			]);
		}
	});
});
