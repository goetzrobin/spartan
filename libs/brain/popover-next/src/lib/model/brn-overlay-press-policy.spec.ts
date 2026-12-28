import {
	type BrnOverlayPressMoment,
	brnDragPressPolicy,
	brnOutsidePressMoment,
	brnPopoverOutsidePress,
	brnPressCloses,
	brnRegisteredPressPolicy,
} from './brn-overlay-press-policy';

const MOMENTS: readonly BrnOverlayPressMoment[] = ['press', 'click', 'drag', 'lift', 'tap'];

describe('when an outside press closes an overlay', () => {
	it.each([
		{ mouse: 'intentional', closes: ['click'] },
		{ mouse: 'sloppy', closes: ['press'] },
	] as const)('a mouse or pen under $mouse closes on $closes', ({ mouse, closes }) => {
		for (const touch of ['intentional', 'sloppy', 'drag'] as const) {
			expect(MOMENTS.filter((moment) => brnPressCloses({ mouse, touch }, 'mouse', moment))).toEqual(closes);
		}
	});

	it.each([
		{ touch: 'intentional', closes: ['click'] },
		{ touch: 'sloppy', closes: ['drag', 'lift', 'tap'] },
		{ touch: 'drag', closes: ['click', 'drag'] },
	] as const)('a touch under $touch closes on $closes', ({ touch, closes }) => {
		for (const mouse of ['intentional', 'sloppy'] as const) {
			expect(MOMENTS.filter((moment) => brnPressCloses({ mouse, touch }, 'touch', moment))).toEqual(closes);
		}
	});

	it('uses the setting of the app first, then the policy of the component, and names drag for the popover itself', () => {
		const component = { mouse: 'sloppy', touch: 'intentional' } as const;
		const app = { mouse: 'intentional', touch: 'sloppy' } as const;
		for (const cover of ['none', 'backdrop'] as const) {
			expect(brnRegisteredPressPolicy(app, component, cover)).toEqual(app);
			expect(brnRegisteredPressPolicy('sloppy', component, cover)).toEqual({ mouse: 'sloppy', touch: 'sloppy' });
			expect(brnRegisteredPressPolicy('component', component, cover)).toEqual(component);
			const own = brnPopoverOutsidePress({ modal: false, cover });
			expect(brnRegisteredPressPolicy('component', own, cover)).toEqual(brnDragPressPolicy(cover));
		}
	});

	it('follows the backdrop, and not drag, for a component that named by-backdrop', () => {
		expect(brnRegisteredPressPolicy('component', 'by-backdrop', 'none')).toEqual({
			mouse: 'intentional',
			touch: 'sloppy',
		});
		expect(brnRegisteredPressPolicy('component', 'by-backdrop', 'backdrop')).toEqual({
			mouse: 'intentional',
			touch: 'intentional',
		});
	});

	it('names the drag policy only for an overlay without a backdrop', () => {
		expect(brnDragPressPolicy('none')).toEqual({ mouse: 'intentional', touch: 'drag' });
		expect(brnDragPressPolicy('backdrop')).toEqual({ mouse: 'intentional', touch: 'intentional' });
	});
});

describe('whether the press has ended when it closes', () => {
	it.each([
		{ moment: 'press', during: 'focus-to-come' },
		{ moment: 'tap', during: 'focus-to-come' },
		{ moment: 'lift', during: 'focus-to-come' },
		{ moment: 'click', during: 'focus-settled' },
		{ moment: 'drag', during: 'focus-settled' },
	] as const)('$moment: $during', ({ moment, during }) => {
		expect(brnOutsidePressMoment(moment)).toBe(during);
	});
});
