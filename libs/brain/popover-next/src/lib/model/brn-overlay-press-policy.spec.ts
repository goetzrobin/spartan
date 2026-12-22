import { type BrnOverlayPressMoment, brnDragPressPolicy, brnPressCloses } from './brn-overlay-press-policy';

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

	it('names the drag policy only for an overlay without a backdrop', () => {
		expect(brnDragPressPolicy('none')).toEqual({ mouse: 'intentional', touch: 'drag' });
		expect(brnDragPressPolicy('backdrop')).toEqual({ mouse: 'intentional', touch: 'intentional' });
	});
});
