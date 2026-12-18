import { describe, expect, it } from 'vitest';
import { brnOptional, brnOptionalId } from './optional';

describe('brnOptional', () => {
	it('reads null and undefined as not set', () => {
		expect([null, undefined].map((value) => brnOptional(value))).toEqual([undefined, undefined]);
	});

	it('keeps a value as it is, also an empty or false one', () => {
		const list = ['a'];
		expect(brnOptional(list)).toBe(list);
		expect([brnOptional(''), brnOptional(0), brnOptional(false)]).toEqual(['', 0, false]);
	});
});

describe('brnOptionalId', () => {
	it('reads null, undefined and an empty id as not set', () => {
		expect([null, undefined, ''].map((value) => brnOptionalId(value))).toEqual([undefined, undefined, undefined]);
	});

	it('keeps any other id as it is', () => {
		expect([brnOptionalId('panel-1'), brnOptionalId(' ')]).toEqual(['panel-1', ' ']);
	});
});
