import { brnSliderCollision, brnSliderPushed } from './brn-slider-collision';
import {
	brnSliderDecimalPrecision,
	brnSliderInputValue,
	brnSliderKeepsDistance,
	brnSliderParseValue,
	brnSliderRoundToStep,
	brnSliderValuesOf,
} from './brn-slider-numbers';

const bounds = (min: number, max: number, step: number, minSteps: number) => ({ min, max, step, minSteps });

describe('slider numbers', () => {
	it('counts the decimals of very small steps', () => {
		expect(brnSliderDecimalPrecision(1e-7)).toBe(7);
		expect(brnSliderDecimalPrecision(-1e-7)).toBe(7);
		expect(brnSliderDecimalPrecision(0.25)).toBe(2);
		expect(brnSliderDecimalPrecision(10)).toBe(0);
	});

	it('reads, clamps and sorts the values of the form value', () => {
		expect(brnSliderValuesOf(null, 10, 90)).toEqual([10]);
		expect(brnSliderValuesOf(120, 0, 100)).toEqual([100]);
		expect(brnSliderValuesOf([80, -5, 30], 0, 100)).toEqual([0, 30, 80]);
		expect(brnSliderParseValue('42')).toBe(42);
		expect(brnSliderParseValue(undefined)).toBeNull();
		expect(brnSliderParseValue(['1', 2])).toEqual([1, 2]);
	});

	it('checks the minimum distance between thumbs', () => {
		expect(brnSliderKeepsDistance(5, 1, 10)).toBe(true);
		expect(brnSliderKeepsDistance([10, 20], 1, 10)).toBe(true);
		expect(brnSliderKeepsDistance([10, 19], 1, 10)).toBe(false);
	});
});

describe('roundValueToStep (Base UI)', () => {
	it('preserves precision from the step origin [sld-245]', () => {
		expect(brnSliderRoundToStep(0.35, 0.1, 0.25)).toBe(0.35);
	});

	it('preserves decimal precision for steps greater than one [sld-246]', () => {
		expect(brnSliderRoundToStep(13.2, 1.5, 10.2)).toBe(13.2);
	});
});

describe('getSliderValue (Base UI)', () => {
	it('clamps a single value to the min/max range [sld-229]', () => {
		expect(brnSliderInputValue(150, 0, 0, 100, false, [50])).toBe(100);
		expect(brnSliderInputValue(-10, 0, 0, 100, false, [50])).toBe(0);
	});

	it('does not let a thumb cross a neighbour whose value is 0 [sld-230]', () => {
		expect(brnSliderInputValue(5, 0, -10, 10, true, [-10, 0])).toEqual([0, 0]);
		expect(brnSliderInputValue(-5, 1, -10, 10, true, [0, 10])).toEqual([0, 0]);
	});

	it('bounds a thumb between its real neighbours [sld-231]', () => {
		expect(brnSliderInputValue(50, 1, 0, 100, true, [20, 40, 80])).toEqual([20, 50, 80]);
		expect(brnSliderInputValue(90, 1, 0, 100, true, [20, 40, 80])).toEqual([20, 80, 80]);
		expect(brnSliderInputValue(10, 1, 0, 100, true, [20, 40, 80])).toEqual([20, 20, 80]);
	});

	it('leaves the outer edges unbounded by missing neighbours [sld-232]', () => {
		expect(brnSliderInputValue(-30, 0, -50, 50, true, [-20, 0])).toEqual([-30, 0]);
		expect(brnSliderInputValue(40, 1, -50, 50, true, [-20, 0])).toEqual([-20, 40]);
	});
});

describe('getPushedThumbValues (Base UI)', () => {
	it('pushes the next thumb forward when moving past it [sld-223]', () => {
		expect(brnSliderPushed([20, 40], 0, 70, bounds(0, 100, 1, 0))).toEqual([70, 70]);
	});

	it('ensures minimum distance between thumbs while pushing forward [sld-224]', () => {
		expect(brnSliderPushed([20, 40], 0, 60, bounds(0, 100, 1, 5))).toEqual([60, 65]);
	});

	it('pushes previous thumbs backward when moving before them [sld-225]', () => {
		expect(brnSliderPushed([20, 40], 1, -10, bounds(0, 100, 1, 0))).toEqual([0, 0]);
	});

	it('pushes multiple thumbs in sequence [sld-226]', () => {
		expect(brnSliderPushed([10, 50, 90], 1, 95, bounds(0, 100, 1, 5))).toEqual([10, 95, 100]);
	});

	it('allows fractional minimum distances [sld-227]', () => {
		const result = brnSliderPushed([0, 1], 0, 1.4, bounds(0, 10, 1, 0.4));
		expect(result[0]).toBe(1.4);
		expect(result[1]).toBe(1.8);
	});

	it('restores pushed thumbs towards their initial value when space allows [sld-228]', () => {
		const initial = [30, 50];
		const pushed = brnSliderPushed(initial, 1, 20, bounds(0, 100, 1, 0), initial);
		expect(pushed).toEqual([20, 20]);
		expect(brnSliderPushed(pushed, 1, 35, bounds(0, 100, 1, 0), initial)).toEqual([30, 35]);
	});
});

describe('resolveThumbCollision (Base UI)', () => {
	const b = bounds(0, 100, 1, 0);
	const five = bounds(0, 100, 1, 5);

	it('prevents thumbs from passing each other when behavior is "none" [sld-233]', () => {
		expect(brnSliderCollision('none', [20, 40], [20, 40], 0, 70, b)).toEqual({
			value: [40, 40],
			thumbIndex: 0,
			swapped: false,
		});
	});

	it('pushes thumbs forward without cling when behavior is "push" [sld-234]', () => {
		expect(brnSliderCollision('push', [20, 40], [20, 40], 0, 70, b)).toEqual({
			value: [70, 70],
			thumbIndex: 0,
			swapped: false,
		});
	});

	it('keeps pushed thumbs in place when moving backward in push mode [sld-235]', () => {
		const pushed = brnSliderCollision('push', [20, 40], [20, 40], 0, 70, b);
		expect(pushed.value).toEqual([70, 70]);
		expect(brnSliderCollision('push', [70, 70], [20, 40], 0, 30, b)).toEqual({
			value: [30, 70],
			thumbIndex: 0,
			swapped: false,
		});
	});

	it('swaps thumbs when behavior is "swap" [sld-236]', () => {
		expect(brnSliderCollision('swap', [20, 40], [20, 40], 0, 65, b)).toEqual({
			value: [40, 65],
			thumbIndex: 1,
			swapped: true,
		});
	});

	it('maintains swap continuity with minimum steps when provided current and initial values [sld-237]', () => {
		const ten = bounds(0, 100, 1, 10);
		const first = brnSliderCollision('swap', [20, 80], [20, 80], 0, 85, ten);
		expect(first).toEqual({ value: [70, 85], thumbIndex: 1, swapped: true });
		expect(brnSliderCollision('swap', [70, 85], [20, 80], first.thumbIndex, 95, ten)).toEqual({
			value: [70, 95],
			thumbIndex: 1,
			swapped: false,
		});
	});

	it('does not swap before reaching neighbour value with minimum steps [sld-238]', () => {
		expect(brnSliderCollision('swap', [40, 45], [25, 45], 0, 44, five)).toEqual({
			value: [40, 45],
			thumbIndex: 0,
			swapped: false,
		});
	});

	it('swaps once reaching the neighbour value with minimum steps [sld-239]', () => {
		expect(brnSliderCollision('swap', [40, 45], [25, 45], 0, 45, five)).toEqual({
			value: [40, 45],
			thumbIndex: 1,
			swapped: true,
		});
	});

	it('does not swap backward before reaching neighbour value with minimum steps [sld-240]', () => {
		expect(brnSliderCollision('swap', [25, 40], [25, 45], 1, 29, five)).toEqual({
			value: [25, 30],
			thumbIndex: 1,
			swapped: false,
		});
	});

	it('swaps backward once reaching the neighbour value with minimum steps [sld-241]', () => {
		expect(brnSliderCollision('swap', [25, 40], [25, 45], 1, 25, five)).toEqual({
			value: [25, 30],
			thumbIndex: 0,
			swapped: true,
		});
	});

	it('does not move the clamped neighbour when swapping across with minimum steps [sld-242]', () => {
		expect(brnSliderCollision('swap', [40, 45], [25, 45], 0, 46, five)).toEqual({
			value: [40, 46],
			thumbIndex: 1,
			swapped: true,
		});
	});

	it('uses current values when a controlled range grows during a swap interaction [sld-243]', () => {
		expect(brnSliderCollision('swap', [20, 40, 60, 80], [20, 40], 1, 70, b)).toEqual({
			value: [20, 60, 70, 80],
			thumbIndex: 2,
			swapped: true,
		});
	});

	it('returns a scalar when the live values shrink to one item during an interaction [sld-244]', () => {
		expect(brnSliderCollision('push', [20], [20, 40], 0, 30, b)).toEqual({ value: 30, thumbIndex: 0, swapped: false });
	});
});
