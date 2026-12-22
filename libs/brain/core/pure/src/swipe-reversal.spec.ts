import { describe, expect, it } from 'vitest';
import { brnPx } from './brn-units';
import { brnSwipeReversed, brnSwipeTurnedAt } from './swipe-reversal';

describe('brnSwipeTurnedAt', () => {
	it.each([
		{ name: 'moves back from ahead', from: 0, position: 120, movement: -30, turned: 120 },
		{ name: 'moves forward from behind', from: 120, position: 100, movement: 5, turned: 100 },
		{ name: 'keeps moving ahead', from: 0, position: 150, movement: 30, turned: 0 },
		{ name: 'keeps moving behind', from: 120, position: 90, movement: -5, turned: 120 },
		{ name: 'does not move', from: 0, position: 150, movement: 0, turned: 0 },
	])('is the position only when the pointer turned: $name', ({ from, position, movement, turned }) => {
		expect(brnSwipeTurnedAt(brnPx(from), brnPx(position), movement)).toBe(turned);
	});
});

describe('brnSwipeReversed', () => {
	it('needs 10px between the first travel and the travel since the turn', () => {
		expect(brnSwipeReversed(['right'], 9, 0)).toBe(false);
		expect(brnSwipeReversed(['right'], 10, 0)).toBe(true);
		expect(brnSwipeReversed(['right'], 5, -5)).toBe(true);
	});

	it('never applies to a swipe that takes two opposite directions', () => {
		expect(brnSwipeReversed(['up', 'down'], 100, 0)).toBe(false);
		expect(brnSwipeReversed(['left', 'right'], 100, 0)).toBe(false);
		expect(brnSwipeReversed(['down', 'right'], 100, 0)).toBe(true);
	});
});
