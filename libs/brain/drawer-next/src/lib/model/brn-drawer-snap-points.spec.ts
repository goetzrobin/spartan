import { brnPx } from '@spartan-ng/brain/core/pure';
import { describe, expect, it } from 'vitest';
import {
	type BrnDrawerSnapLayout,
	type BrnDrawerSnapPoint,
	brnDrawerActiveSnapPoint,
	brnDrawerClosestIndex,
	brnDrawerResolveSnapPoints,
	brnDrawerSnapPointSwipeMovement,
} from './brn-drawer-snap-points';

function layout(popupHeight = 300, viewportHeight = 400, rootFontSize = 16): BrnDrawerSnapLayout {
	return { popupHeight: brnPx(popupHeight), viewportHeight: brnPx(viewportHeight), rootFontSize: brnPx(rootFontSize) };
}

function activeOffset(snapPoints: readonly BrnDrawerSnapPoint[], active: BrnDrawerSnapPoint | null, at = layout()) {
	return brnDrawerActiveSnapPoint(active, brnDrawerResolveSnapPoints(snapPoints, at), at)?.offset ?? null;
}

describe('getSnapPointSwipeMovement', () => {
	it('returns the raw movement when the drag does not overshoot the open edge [drw-282]', () => {
		expect(brnDrawerSnapPointSwipeMovement(100, -50)).toBe(-50);
		expect(brnDrawerSnapPointSwipeMovement(0, 20)).toBe(20);
	});

	it('returns the raw movement at the open edge (nextOffset === 0) [drw-283]', () => {
		expect(brnDrawerSnapPointSwipeMovement(100, -100)).toBe(-100);
	});

	it('damps the movement with a square root once the drag overshoots the open edge [drw-284]', () => {
		expect(brnDrawerSnapPointSwipeMovement(0, -150)).toBeCloseTo(-Math.sqrt(150));
		expect(brnDrawerSnapPointSwipeMovement(100, -250)).toBeCloseTo(-Math.sqrt(150) - 100);
	});
});

describe('closestSnapPointIndex', () => {
	it('returns the closest value and keeps the first value on ties [drw-285]', () => {
		expect(brnDrawerClosestIndex([100, 200, 300], 240)).toBe(1);
		expect(brnDrawerClosestIndex([100, 200], 150)).toBe(0);
	});

	it('returns -1 when there are no values [drw-286]', () => {
		expect(brnDrawerClosestIndex([], 100)).toBe(-1);
	});
});

describe('Drawer snap point composition', () => {
	it('resolves supported units, filters invalid values, clamps heights, and keeps the last duplicate [drw-44]', () => {
		const at = layout(300, 400, 20);
		const snapPoints: BrnDrawerSnapPoint[] = [
			Number.NaN,
			'invalid',
			'invalidpx',
			'invalidrem',
			-1,
			'2rem',
			'100px',
			200,
			200.5,
			800,
		];

		expect(brnDrawerResolveSnapPoints(snapPoints, at)).toEqual([
			{ value: -1, height: 0, offset: 300 },
			{ value: '2rem', height: 40, offset: 260 },
			{ value: '100px', height: 100, offset: 200 },
			{ value: 200.5, height: 200.5, offset: 99.5 },
			{ value: 800, height: 300, offset: 0 },
		]);
		expect(activeOffset(snapPoints, 200, at)).toBe(99.5);
	});

	it('compares a height only with the later snap points that were kept [drw-45]', () => {
		expect(brnDrawerResolveSnapPoints([102, '101px', '100px'], layout())).toEqual([
			{ value: 102, height: 102, offset: 198 },
			{ value: '100px', height: 100, offset: 200 },
		]);
	});

	it('uses fractional and pixel snap points and resolves null or invalid active values as closed [drw-46]', () => {
		const snapPoints: BrnDrawerSnapPoint[] = [0.5, 200, '2rem'];

		expect(activeOffset(snapPoints, 200)).toBe(100);
		expect(activeOffset(snapPoints, null)).toBeNull();
		expect(activeOffset(snapPoints, 'invalid')).toBeNull();
	});

	it('produces no resolved snap point when the list is empty [drw-47]', () => {
		expect(brnDrawerResolveSnapPoints([], layout())).toEqual([]);
		expect(activeOffset([], null)).toBeNull();
	});

	it('resolves a single snap point without a deduplication pass [drw-48]', () => {
		expect(brnDrawerResolveSnapPoints(['100px'], layout())).toEqual([{ value: '100px', height: 100, offset: 200 }]);
		expect(activeOffset(['100px'], '100px')).toBe(200);
	});

	it('resolves nothing before the viewport and the popup are measured', () => {
		expect(brnDrawerResolveSnapPoints([0.5], layout(0, 400))).toEqual([]);
		expect(brnDrawerResolveSnapPoints([0.5], layout(300, 0))).toEqual([]);
	});
});
