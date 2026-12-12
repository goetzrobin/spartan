import { describe, expect, test } from 'vitest';
import { brnLayoutNumbersEqual as layoutNumbersEqual } from './brn-resizable-numbers';

describe('layoutNumbersEqual', () => {
	test.each([
		[0, 0, true],
		[-1, -1, true],
		[1, 1, true],
		[0, 1, false],
		[0, -1, false],
		[1, -1, false],
		[-1, 1, false],
	])('compare: %i, %i -> %o [rrp-320]', (a, b, expected) => {
		expect(layoutNumbersEqual(a, b)).toBe(expected);
	});
});
