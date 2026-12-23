import { describe, expect, it } from 'vitest';
import { brnFieldValuesEqual } from './brn-field-validity';

describe('brnFieldValuesEqual', () => {
	it.each([
		[null, null, true],
		[[], [], true],
		[null, [], true],
		[[], null, true],
		[null, ['a'], false],
		[['a'], null, false],
		[['a'], ['a'], true],
		[['a'], ['b'], false],
		[['a'], [], false],
		[null, '', false],
		[null, undefined, false],
		[undefined, [], false],
		['', [], false],
		[0, [], false],
	])('compares %j with %j', (a, b, expected) => {
		expect(brnFieldValuesEqual(a, b)).toBe(expected);
	});
});
