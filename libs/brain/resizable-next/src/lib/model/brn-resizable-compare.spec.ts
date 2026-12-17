import { describe, expect, test } from 'vitest';
import { brnCompareLayoutNumbers as compareLayoutNumbers } from './brn-resizable-numbers';

describe('compareLayoutNumbers', () => {
	test.each([
		[0, 0, 0],
		[0, 1, -1],
		[0, 25, -1],
		[50, 100, -1],
		[0, -1, 1],
		[50, 25, 1],
		[-50, -100, 1],
	])('compare: %i, %i -> %i [rrp-283]', (a, b, expected) => {
		expect(compareLayoutNumbers(a, b)).toBe(expected);
	});
});
