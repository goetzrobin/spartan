import { describe, expect, it } from 'vitest';
import {
	type BrnSelectAlignedScroll,
	type BrnSelectAlignmentMeasure,
	type BrnSelectBox,
	brnSelectAlignedResize,
	brnSelectAlignmentPlacement,
	brnSelectAlignmentPlan,
} from './brn-select-alignment';
import { px } from './brn-select-table-fixture.test';

const TOLERANCE = px(1);

function box(left: number, top: number, width: number, height: number): BrnSelectBox {
	return { left: px(left), top: px(top), width: px(width), height: px(height) };
}

interface Layout {
	readonly viewportHeight: number;
	readonly triggerTop: number;
	readonly positionerHeight: number;
	readonly scrollHeight: number;
	readonly textTop: number;
}

function measured(layout: Layout, rest: Partial<BrnSelectAlignmentMeasure> = {}): BrnSelectAlignmentMeasure {
	return {
		trigger: box(10, layout.triggerTop, 80, 30),
		positioner: box(10, 0, 108, layout.positionerHeight),
		value: box(10, layout.triggerTop, 60, 30),
		text: box(10, layout.textTop, 80, 30),
		scrollHeight: px(layout.scrollHeight),
		borderBottom: px(0),
		marginTop: null,
		marginBottom: null,
		minHeight: null,
		maxPopupHeight: null,
		viewportWidth: px(400),
		viewportHeight: px(layout.viewportHeight),
		rtl: false,
		pinchZoomed: false,
		...rest,
	};
}

const NEAR_TOP: Layout = { viewportHeight: 720, triggerTop: 300, positionerHeight: 200, scrollHeight: 400, textTop: 0 };
const NEAR_END: Layout = {
	viewportHeight: 400,
	triggerTop: 200,
	positionerHeight: 200,
	scrollHeight: 400,
	textTop: 300,
};

function placed(measure: BrnSelectAlignmentMeasure, maxScrollTop: number) {
	return brnSelectAlignmentPlacement(brnSelectAlignmentPlan(measure), px(maxScrollTop), TOLERANCE);
}

function scrolled(scrollTop: number, rest: Partial<BrnSelectAlignedScroll> = {}): BrnSelectAlignedScroll {
	return {
		scrollTop: px(scrollTop),
		maxScrollTop: px(200),
		positionerHeight: px(200),
		viewportHeight: px(720),
		marginTop: px(10),
		marginBottom: px(10),
		maxPopupHeight: null,
		...rest,
	};
}

describe('select/popup/SelectPopup.tsx initial placement', () => {
	it('sizes the positioner to the space under the trigger and keeps it at the trigger inline start', () => {
		const plan = brnSelectAlignmentPlan(measured(NEAR_TOP));
		expect(plan).toMatchObject({ left: 10, height: 410, marginTop: 10, marginBottom: 10, scrollTop: 0 });
		expect(plan.collides).toBe(false);
	});

	it('moves the positioner so the text of the item sits over the text of the value', () => {
		const measure = measured(NEAR_TOP, { positioner: box(40, 0, 108, 200), text: box(64, 0, 80, 30) });
		expect(brnSelectAlignmentPlan(measure).left).toBe(5);
		const shifted = measured(NEAR_TOP, { value: box(120, 300, 60, 30), positioner: box(40, 0, 108, 200) });
		expect(brnSelectAlignmentPlan({ ...shifted, text: box(64, 0, 80, 30) }).left).toBe(96);
	});

	it('aligns the inline end in rtl, and the trigger edge when there is no text to align', () => {
		const rtl = measured(NEAR_TOP, {
			rtl: true,
			positioner: box(100, 0, 108, 200),
			value: box(150, 300, 60, 30),
			text: box(110, 0, 80, 30),
		});
		expect(brnSelectAlignmentPlan(rtl).left).toBe(100 + (210 - 190));
		const bare = measured(NEAR_TOP, { rtl: true, trigger: box(200, 300, 80, 30), text: null });
		expect(brnSelectAlignmentPlan(bare).left).toBe(280 - 108);
		expect(brnSelectAlignmentPlan(bare).originY).toBe(null);
	});

	it('keeps the positioner 5px inside the viewport', () => {
		const wide = measured(NEAR_TOP, { trigger: box(390, 300, 80, 30), value: null });
		expect(brnSelectAlignmentPlan(wide).left).toBe(400 - 5 - 108);
		const left = measured(NEAR_TOP, { trigger: box(-40, 300, 80, 30), value: null });
		expect(brnSelectAlignmentPlan(left).left).toBe(5);
	});

	it('pins the popup to the bottom when the selection sits near the top of the list', () => {
		expect(placed(measured(NEAR_TOP), 200)).toEqual({
			kind: 'placed',
			pin: { kind: 'bottom', scrollTop: 0 },
			growth: { kind: 'growing', edge: 'bottom' },
			originY: 7.5,
		});
	});

	it('pins the popup to the top and scrolls to the end when the selection sits near the end of the list', () => {
		expect(placed(measured(NEAR_END), 100)).toEqual({
			kind: 'placed',
			pin: { kind: 'top', top: 0, height: 190 },
			growth: { kind: 'growing', edge: 'top' },
			originY: 100,
		});
	});

	it('is flush with the top when the positioner is at least as tall as the usable viewport', () => {
		const result = placed(measured({ ...NEAR_END, positionerHeight: 380 }), 100);
		expect(result).toMatchObject({
			pin: { kind: 'top', top: 0, height: 370 },
			growth: { kind: 'growing', edge: 'top' },
		});
	});

	it('treats a short popup as pinned to the top when its maximum scroll is off by a pixel', () => {
		const measure = measured(
			{
				viewportHeight: 646,
				triggerTop: 170.3793487548828,
				positionerHeight: 63.96739196777344,
				scrollHeight: 64,
				textTop: 0,
			},
			{ value: null, text: null, viewportWidth: px(300) },
		);
		const result = placed(measure, 1);
		expect(result).toMatchObject({ kind: 'placed', growth: { kind: 'fixed' } });
		expect(result.kind === 'placed' && result.pin.kind === 'top' && result.pin.top > 0).toBe(true);
	});

	it('stays aligned when the height is fractionally below the content height', () => {
		const measure = measured(
			{
				viewportHeight: 646,
				triggerTop: 170.3793487548828,
				positionerHeight: 63.96739196777344,
				scrollHeight: 64,
				textTop: 0,
			},
			{ value: null, text: null },
		);
		expect(placed(measure, 1).kind).toBe('placed');
	});

	it.each([
		['the trigger is within 20px of the top', measured({ ...NEAR_TOP, triggerTop: 19 }), 200],
		['the trigger is within 20px of the bottom', measured({ ...NEAR_TOP, triggerTop: 651 }), 200],
		['the visual viewport is pinch-zoomed in WebKit', measured(NEAR_TOP, { pinchZoomed: true }), 200],
		['the height falls below the minimum', measured({ ...NEAR_END, positionerHeight: 60, scrollHeight: 400 }), 100],
	] as const)('falls back to the anchored popup when %s', (_name, measure, maxScrollTop) => {
		expect(placed(measure, maxScrollTop)).toEqual({ kind: 'refused' });
	});

	it('uses 10px margins and a 100px minimum height when they are unset or zero', () => {
		const zero = measured(NEAR_TOP, { marginTop: px(0), marginBottom: px(0), minHeight: px(0) });
		expect(brnSelectAlignmentPlan(zero)).toMatchObject({ marginTop: 10, marginBottom: 10, minHeight: 100 });
		const own = measured(NEAR_TOP, { marginTop: px(4), marginBottom: px(6), minHeight: px(40) });
		expect(brnSelectAlignmentPlan(own)).toMatchObject({ marginTop: 4, marginBottom: 6, minHeight: 40, height: 416 });
	});

	it('stops growing at once when the popup starts at its max-height', () => {
		expect(placed(measured(NEAR_TOP, { maxPopupHeight: px(100) }), 200)).toMatchObject({ growth: { kind: 'fixed' } });
	});

	it('centres the transform origin when the positioner has no height', () => {
		expect(placed(measured({ ...NEAR_TOP, positionerHeight: 0, textTop: 100 }), 200)).toMatchObject({
			pin: { kind: 'bottom', scrollTop: 0 },
			originY: 50,
		});
	});
});

describe('select/popup/SelectPopup.tsx handleScroll', () => {
	it('turns the scrolled distance of a bottom-pinned popup into height and scrolls back to the top', () => {
		expect(brnSelectAlignedResize('bottom', scrolled(100), TOLERANCE)).toEqual({
			height: 300,
			scroll: { kind: 'near', top: 0 },
			grows: true,
		});
	});

	it('consumes a sub-pixel overscroll into the height', () => {
		expect(brnSelectAlignedResize('bottom', scrolled(0.5), TOLERANCE)).toEqual({
			height: 200.5,
			scroll: { kind: 'set', top: 0 },
			grows: true,
		});
	});

	it('leaves the height alone when the list is already at the pinned edge', () => {
		expect(brnSelectAlignedResize('bottom', scrolled(0), TOLERANCE)).toEqual({
			height: null,
			scroll: { kind: 'set', top: 0 },
			grows: true,
		});
	});

	it('grows a top-pinned popup upward and keeps the list at its end', () => {
		const scroll = scrolled(0, { maxScrollTop: px(100), viewportHeight: px(400) });
		expect(brnSelectAlignedResize('top', scroll, TOLERANCE)).toEqual({
			height: 300,
			scroll: { kind: 'near-end' },
			grows: true,
		});
	});

	it('stops growing a top-pinned popup once it fills the available height', () => {
		const scroll = scrolled(0, { maxScrollTop: px(100), viewportHeight: px(400), positionerHeight: px(300) });
		expect(brnSelectAlignedResize('top', scroll, TOLERANCE)).toEqual({
			height: 380,
			scroll: { kind: 'keep' },
			grows: false,
		});
	});

	it('pins a top-pinned popup that already fills the viewport to the end of the list', () => {
		const scroll = scrolled(100, { maxScrollTop: px(100), viewportHeight: px(400), positionerHeight: px(380) });
		expect(brnSelectAlignedResize('top', scroll, TOLERANCE)).toEqual({
			height: null,
			scroll: { kind: 'set', top: 100 },
			grows: false,
		});
	});

	it('clamps to the max-height of the popup and keeps the remaining scroll', () => {
		const scroll = scrolled(14, {
			maxScrollTop: px(372),
			positionerHeight: px(225.538),
			maxPopupHeight: px(225.538),
		});
		const result = brnSelectAlignedResize('bottom', scroll, TOLERANCE);
		expect(result).toMatchObject({ height: 226, scroll: { kind: 'near' }, grows: false });
		expect(result.scroll.kind === 'near' ? result.scroll.top : Number.NaN).toBeCloseTo(14);
	});

	it('never asks for a height of zero when the viewport is smaller than the margins', () => {
		const result = brnSelectAlignedResize('bottom', scrolled(100, { viewportHeight: px(20) }), TOLERANCE);
		expect(result).toEqual({ height: null, scroll: { kind: 'near', top: 300 }, grows: false });
	});
});
