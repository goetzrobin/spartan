import { BRN_COVERING_GUTTER_PX, brnCoversViewport } from './brn-popover-scroll-lock';

const VIEWPORT = 400;

describe('brnCoversViewport', () => {
	it('covers the viewport when the popup is at most 20px narrower than it', () => {
		expect(BRN_COVERING_GUTTER_PX).toBe(20);
		expect(brnCoversViewport(VIEWPORT + 10, VIEWPORT)).toBe(true);
		expect(brnCoversViewport(VIEWPORT, VIEWPORT)).toBe(true);
		expect(brnCoversViewport(VIEWPORT - 20, VIEWPORT)).toBe(true);
	});

	it('does not cover the viewport when the popup is more than 20px narrower than it', () => {
		expect(brnCoversViewport(VIEWPORT - 20.5, VIEWPORT)).toBe(false);
		expect(brnCoversViewport(VIEWPORT - 21, VIEWPORT)).toBe(false);
		expect(brnCoversViewport(200, VIEWPORT)).toBe(false);
	});

	it('does not cover a viewport or a popup that has no width', () => {
		expect(brnCoversViewport(0, VIEWPORT)).toBe(false);
		expect(brnCoversViewport(VIEWPORT, 0)).toBe(false);
		expect(brnCoversViewport(0, 0)).toBe(false);
	});
});
