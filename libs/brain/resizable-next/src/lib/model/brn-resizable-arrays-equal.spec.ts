import { describe, expect, test } from 'vitest';
import { brnArraysEqual as isArrayEqual } from './brn-resizable-numbers';

describe('isArrayEqual', () => {
	test('should work [rrp-338]', () => {
		expect(isArrayEqual([1, 2], [1])).toBe(false);
		expect(isArrayEqual([1], [1, 2])).toBe(false);
		expect(isArrayEqual([1, 2, 3], [1, 2, 3])).toBe(true);
	});
});
