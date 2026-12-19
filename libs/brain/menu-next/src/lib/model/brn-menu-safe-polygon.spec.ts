import { brnPx } from '@spartan-ng/brain/core';
import { type BrnBox, brnPointInPolygon, brnPointNearBox, brnSafePolygon, brnSideOf } from './brn-menu-safe-polygon';

const trigger: BrnBox = { left: 0, top: 40, right: 100, bottom: 60 };
const right: BrnBox = { left: 104, top: 40, right: 204, bottom: 240 };
const left: BrnBox = { left: -204, top: 40, right: -104, bottom: 240 };

describe('brnSideOf', () => {
	it('finds the side of the trigger the submenu is on', () => {
		expect(brnSideOf(trigger, right)).toBe('right');
		expect(brnSideOf(trigger, left)).toBe('left');
		expect(brnSideOf(trigger, { left: 0, top: 64, right: 100, bottom: 200 })).toBe('bottom');
		expect(brnSideOf(trigger, { left: 0, top: -200, right: 100, bottom: 36 })).toBe('top');
	});

	it('still says right for a submenu that overlaps the trigger edge by a pixel', () => {
		expect(brnSideOf(trigger, { ...right, left: 99 })).toBe('right');
	});
});

describe('brnSafePolygon', () => {
	const exit = { x: 80, y: 50 };
	const polygon = brnSafePolygon(exit, right, 'right');

	it('holds the straight path from the exit point to the submenu', () => {
		expect(brnPointInPolygon({ x: 90, y: 50 }, polygon)).toBe(true);
		expect(brnPointInPolygon({ x: 102, y: 50 }, polygon)).toBe(true);
	});

	it('holds a diagonal path toward the far corner of the submenu', () => {
		expect(brnPointInPolygon({ x: 92, y: 140 }, polygon)).toBe(true);
		expect(brnPointInPolygon({ x: 100, y: 200 }, polygon)).toBe(true);
	});

	it('holds the submenu itself', () => {
		expect(brnPointInPolygon({ x: 150, y: 120 }, polygon)).toBe(true);
	});

	it('leaves out a point straight below the exit point', () => {
		expect(brnPointInPolygon({ x: 80, y: 90 }, polygon)).toBe(false);
		expect(brnPointInPolygon({ x: 40, y: 120 }, polygon)).toBe(false);
	});

	it('leaves out points behind the exit point and beyond the submenu', () => {
		expect(brnPointInPolygon({ x: 60, y: 50 }, polygon)).toBe(false);
		expect(brnPointInPolygon({ x: 260, y: 120 }, polygon)).toBe(false);
		expect(brnPointInPolygon({ x: 150, y: 300 }, polygon)).toBe(false);
	});

	it('bleeds a few pixels behind the exit point so the first move is inside', () => {
		expect(brnPointInPolygon({ x: 78, y: 50 }, polygon)).toBe(true);
		expect(brnPointInPolygon({ x: 78, y: 50 }, brnSafePolygon(exit, right, 'right', 0))).toBe(false);
	});

	it('mirrors for a submenu on the left', () => {
		const mirrored = brnSafePolygon({ x: 20, y: 50 }, left, 'left');
		expect(brnPointInPolygon({ x: -40, y: 140 }, mirrored)).toBe(true);
		expect(brnPointInPolygon({ x: -150, y: 120 }, mirrored)).toBe(true);
		expect(brnPointInPolygon({ x: 20, y: 90 }, mirrored)).toBe(false);
		expect(brnPointInPolygon({ x: 40, y: 50 }, mirrored)).toBe(false);
	});

	it('works for a submenu below and above', () => {
		const below = brnSafePolygon({ x: 50, y: 55 }, { left: 0, top: 64, right: 100, bottom: 200 }, 'bottom');
		expect(brnPointInPolygon({ x: 30, y: 62 }, below)).toBe(true);
		expect(brnPointInPolygon({ x: 50, y: 40 }, below)).toBe(false);
		const above = brnSafePolygon({ x: 50, y: 45 }, { left: 0, top: -200, right: 100, bottom: 36 }, 'top');
		expect(brnPointInPolygon({ x: 70, y: 38 }, above)).toBe(true);
		expect(brnPointInPolygon({ x: 50, y: 60 }, above)).toBe(false);
	});
});

describe('brnPointNearBox', () => {
	it('holds inside the box and within the reach around it', () => {
		expect(brnPointNearBox({ x: 50, y: 50 }, trigger, brnPx(8))).toBe(true);
		expect(brnPointNearBox({ x: 50, y: 68 }, trigger, brnPx(8))).toBe(true);
		expect(brnPointNearBox({ x: 108, y: 32 }, trigger, brnPx(8))).toBe(true);
	});

	it('does not hold past the reach on either axis', () => {
		expect(brnPointNearBox({ x: 50, y: 69 }, trigger, brnPx(8))).toBe(false);
		expect(brnPointNearBox({ x: 109, y: 50 }, trigger, brnPx(8))).toBe(false);
		expect(brnPointNearBox({ x: 50, y: 31 }, trigger, brnPx(8))).toBe(false);
	});
});
