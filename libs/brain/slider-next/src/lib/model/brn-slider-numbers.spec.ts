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
	it('rounds to the step from the step origin', () => {
		expect(brnSliderRoundToStep(0.35, 0.1, 0.25)).toBe(0.35);
		expect(brnSliderRoundToStep(13.2, 1.5, 10.2)).toBe(13.2);
	});

	it('counts the decimals of very small steps', () => {
		expect(brnSliderDecimalPrecision(1e-7)).toBe(7);
		expect(brnSliderDecimalPrecision(-1e-7)).toBe(7);
		expect(brnSliderDecimalPrecision(0.25)).toBe(2);
		expect(brnSliderDecimalPrecision(10)).toBe(0);
	});

	it('clamps a single value and bounds a thumb between its neighbours', () => {
		expect(brnSliderInputValue(150, 0, 0, 100, false, [50])).toBe(100);
		expect(brnSliderInputValue(-10, 0, 0, 100, false, [50])).toBe(0);
		expect(brnSliderInputValue(5, 0, -10, 10, true, [-10, 0])).toEqual([0, 0]);
		expect(brnSliderInputValue(-5, 1, -10, 10, true, [0, 10])).toEqual([0, 0]);
		expect(brnSliderInputValue(50, 1, 0, 100, true, [20, 40, 80])).toEqual([20, 50, 80]);
		expect(brnSliderInputValue(90, 1, 0, 100, true, [20, 40, 80])).toEqual([20, 80, 80]);
		expect(brnSliderInputValue(-30, 0, -50, 50, true, [-20, 0])).toEqual([-30, 0]);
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

describe('slider pushed thumbs', () => {
	it('pushes the next thumb forward and keeps the minimum distance', () => {
		expect(brnSliderPushed([20, 40], 0, 70, bounds(0, 100, 1, 0))).toEqual([70, 70]);
		expect(brnSliderPushed([20, 40], 0, 60, bounds(0, 100, 1, 5))).toEqual([60, 65]);
		expect(brnSliderPushed([20, 40], 1, -10, bounds(0, 100, 1, 0))).toEqual([0, 0]);
		expect(brnSliderPushed([10, 50, 90], 1, 95, bounds(0, 100, 1, 5))).toEqual([10, 95, 100]);
	});

	it('allows fractional minimum distances', () => {
		const result = brnSliderPushed([0, 1], 0, 1.4, bounds(0, 10, 1, 0.4));
		expect(result[0]).toBe(1.4);
		expect(result[1]).toBe(1.8);
	});

	it('restores pushed thumbs towards their initial value when space allows', () => {
		const initial = [30, 50];
		const pushed = brnSliderPushed(initial, 1, 20, bounds(0, 100, 1, 0), initial);
		expect(pushed).toEqual([20, 20]);
		expect(brnSliderPushed(pushed, 1, 35, bounds(0, 100, 1, 0), initial)).toEqual([30, 35]);
	});
});

describe('slider thumb collision', () => {
	const b = bounds(0, 100, 1, 0);

	it('stops at the neighbour with none, pushes with push and swaps with swap', () => {
		expect(brnSliderCollision('none', [20, 40], [20, 40], 0, 70, b)).toEqual({
			value: [40, 40],
			thumbIndex: 0,
			swapped: false,
		});
		expect(brnSliderCollision('push', [20, 40], [20, 40], 0, 70, b)).toEqual({
			value: [70, 70],
			thumbIndex: 0,
			swapped: false,
		});
		expect(brnSliderCollision('swap', [20, 40], [20, 40], 0, 65, b)).toEqual({
			value: [40, 65],
			thumbIndex: 1,
			swapped: true,
		});
	});

	it('keeps pushed thumbs in place when moving backward in push mode', () => {
		const pushed = brnSliderCollision('push', [20, 40], [20, 40], 0, 70, b);
		expect(pushed.value).toEqual([70, 70]);
		expect(brnSliderCollision('push', [70, 70], [20, 40], 0, 30, b).value).toEqual([30, 70]);
	});

	it('keeps swap continuity with minimum steps', () => {
		const ten = bounds(0, 100, 1, 10);
		const first = brnSliderCollision('swap', [20, 80], [20, 80], 0, 85, ten);
		expect(first).toEqual({ value: [70, 85], thumbIndex: 1, swapped: true });
		expect(brnSliderCollision('swap', [70, 85], [20, 80], 1, 95, ten)).toEqual({
			value: [70, 95],
			thumbIndex: 1,
			swapped: false,
		});
	});

	it('swaps only once the neighbour value is reached with minimum steps', () => {
		const five = bounds(0, 100, 1, 5);
		expect(brnSliderCollision('swap', [40, 45], [25, 45], 0, 44, five)).toEqual({
			value: [40, 45],
			thumbIndex: 0,
			swapped: false,
		});
		expect(brnSliderCollision('swap', [40, 45], [25, 45], 0, 45, five)).toEqual({
			value: [40, 45],
			thumbIndex: 1,
			swapped: true,
		});
		expect(brnSliderCollision('swap', [25, 40], [25, 45], 1, 29, five)).toEqual({
			value: [25, 30],
			thumbIndex: 1,
			swapped: false,
		});
		expect(brnSliderCollision('swap', [25, 40], [25, 45], 1, 25, five)).toEqual({
			value: [25, 30],
			thumbIndex: 0,
			swapped: true,
		});
		expect(brnSliderCollision('swap', [40, 45], [25, 45], 0, 46, five)).toEqual({
			value: [40, 46],
			thumbIndex: 1,
			swapped: true,
		});
	});

	it('uses the current values when a controlled range grows during a swap', () => {
		expect(brnSliderCollision('swap', [20, 40, 60, 80], [20, 40], 1, 70, b)).toEqual({
			value: [20, 60, 70, 80],
			thumbIndex: 2,
			swapped: true,
		});
	});

	it('returns a scalar when the live values shrink to one item', () => {
		expect(brnSliderCollision('push', [20], [20, 40], 0, 30, b)).toEqual({ value: 30, thumbIndex: 0, swapped: false });
	});
});
