import { describe, expect, it } from 'vitest';
import { brnOptionalId } from './optional-id';

describe('brnOptionalId', () => {
	it('reads null and undefined as not set', () => {
		expect([null, undefined].map(brnOptionalId)).toEqual([undefined, undefined]);
	});

	it('keeps an id as it is, also an empty one', () => {
		expect(brnOptionalId('terms')).toBe('terms');
		expect(brnOptionalId('')).toBe('');
	});
});
