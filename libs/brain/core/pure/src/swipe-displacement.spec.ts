import { describe, expect, it } from 'vitest';
import { brnSwipeDisplacement } from './swipe-displacement';

describe('brnSwipeDisplacement', () => {
	it.each([
		['up', 5],
		['down', -5],
		['left', -3],
		['right', 3],
	] as const)('measures a travel toward %s as positive and away from it as negative', (direction, travel) => {
		expect(brnSwipeDisplacement(direction, 3, -5)).toBe(travel);
	});
});
