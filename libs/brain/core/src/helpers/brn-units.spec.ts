import { brnMs, brnPx, type BrnMs, type BrnPx } from './brn-units';

describe(brnMs.name, () => {
	it('keeps a finite, non-negative duration as it is', () => {
		const zero: BrnMs = brnMs(0);
		expect(zero).toBe(0);
		expect(brnMs(300)).toBe(300);
		expect(brnMs(12.5)).toBe(12.5);
	});

	it('rejects a negative duration', () => {
		expect(() => brnMs(-1)).toThrow(RangeError);
		expect(() => brnMs(-0.5)).toThrow(RangeError);
	});

	it('rejects a duration that is not finite', () => {
		expect(() => brnMs(Number.NaN)).toThrow(RangeError);
		expect(() => brnMs(Number.POSITIVE_INFINITY)).toThrow(RangeError);
	});
});

describe(brnPx.name, () => {
	it('keeps a finite offset as it is, negative included', () => {
		const offset: BrnPx = brnPx(-4);
		expect(offset).toBe(-4);
		expect(brnPx(0)).toBe(0);
		expect(brnPx(8.5)).toBe(8.5);
	});

	it('rejects an offset that is not finite', () => {
		expect(() => brnPx(Number.NaN)).toThrow(RangeError);
		expect(() => brnPx(Number.NEGATIVE_INFINITY)).toThrow(RangeError);
	});
});
