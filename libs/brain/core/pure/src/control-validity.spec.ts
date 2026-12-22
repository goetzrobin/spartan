import { describe, expect, it } from 'vitest';
import { brnControlValidity } from './control-validity';

describe('brnControlValidity', () => {
	it('shows no validity before a validation, and valid only after one passed', () => {
		expect([null, true, false].map((valid) => brnControlValidity(valid, false))).toEqual(['none', 'valid', 'none']);
	});

	it('is invalid before it is valid', () => {
		expect([null, true, false].map((valid) => brnControlValidity(valid, true))).toEqual([
			'invalid',
			'invalid',
			'invalid',
		]);
	});
});
