import type { BrnMs } from '@spartan-ng/brain/core';
import { brnMsInput } from './brn-popover-inputs';

describe('brnMsInput', () => {
	it('reads a duration in milliseconds as BrnMs', () => {
		const read = brnMsInput('closeDelay', 150);
		const zero: BrnMs = read(0);
		expect(zero).toBe(0);
		expect(read(120)).toBe(120);
		expect(read('80')).toBe(80);
	});

	it.each([undefined, null, ''])('uses the fallback for %j, which means "not set"', (value) => {
		expect(brnMsInput('delay', 300)(value)).toBe(300);
	});

	it.each([-1, 'soon', Number.NaN, Number.POSITIVE_INFINITY])('rejects %j with the input name and a fix', (value) => {
		expect(() => brnMsInput('delay', 300)(value)).toThrow(
			/^BrnPopover: delay must be 0 or more milliseconds, got ".*"\. .*Fix: set `delay` to `0` or more\.$/,
		);
	});

	it('rejects a fallback that is not a duration', () => {
		expect(() => brnMsInput('delay', -5)(undefined)).toThrow(RangeError);
	});
});
