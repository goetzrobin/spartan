import { describe, expect, it } from 'vitest';
import { brnPointerReversed } from './pointer-reversal';
import type { BrnSide } from './side';

const LAST = { x: 100, y: 100 };

const AWAY: readonly { toward: BrnSide; x: number; y: number }[] = [
	{ toward: 'top', x: 0, y: 1 },
	{ toward: 'bottom', x: 0, y: -1 },
	{ toward: 'left', x: 1, y: 0 },
	{ toward: 'right', x: -1, y: 0 },
];

describe.each(AWAY)('brnPointerReversed toward $toward', ({ toward, x, y }) => {
	const moved = (away: number, across = 0) => ({
		x: LAST.x + x * away + Math.abs(y) * across,
		y: LAST.y + y * away + Math.abs(x) * across,
	});

	it('is a reversal once the pointer moves back by more than two pixels', () => {
		expect(brnPointerReversed(toward, LAST, moved(3))).toBe(true);
	});

	it('takes a move back of two pixels as jitter', () => {
		expect(brnPointerReversed(toward, LAST, moved(2))).toBe(false);
	});

	it('is no reversal when the pointer moves on toward the popup', () => {
		expect(brnPointerReversed(toward, LAST, moved(-40))).toBe(false);
	});

	it('is no reversal when the pointer moves only across the way to the popup', () => {
		expect(brnPointerReversed(toward, LAST, moved(0, 40))).toBe(false);
		expect(brnPointerReversed(toward, LAST, moved(0, -40))).toBe(false);
	});
});
