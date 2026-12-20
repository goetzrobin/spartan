import { brnSliderClamp, brnSliderFixed, type BrnSliderNumericValue } from './brn-slider-numbers';

export type BrnSliderThumbCollision = 'push' | 'swap' | 'none';

export interface BrnSliderBounds {
	readonly min: number;
	readonly max: number;
	readonly step: number;
	readonly minSteps: number;
}

export interface BrnSliderCollisionResult {
	readonly value: BrnSliderNumericValue;
	readonly thumbIndex: number;
	readonly swapped: boolean;
}

const SWAP_EPSILON = 1e-7;

function at(values: readonly number[], index: number): number {
	return values[index] ?? Number.NaN;
}

export function brnSliderPushed(
	values: readonly number[],
	index: number,
	next: number,
	bounds: BrnSliderBounds,
	initial: readonly number[] = values,
): number[] {
	const gap = bounds.step * bounds.minSteps;
	const last = values.length - 1;
	const pushed = values.slice();
	pushed[index] = brnSliderClamp(next, bounds.min + index * gap, bounds.max - (last - index) * gap);
	for (let i = index + 1; i <= last; i += 1) {
		const start = initial[i];
		const candidate = start !== undefined && start < at(values, i) ? start : at(values, i);
		pushed[i] = brnSliderClamp(candidate, at(pushed, i - 1) + gap, bounds.max - (last - i) * gap);
	}
	for (let i = index - 1; i >= 0; i -= 1) {
		const start = initial[i];
		const candidate = start !== undefined && start > at(values, i) ? start : at(values, i);
		pushed[i] = brnSliderClamp(candidate, bounds.min + i * gap, at(pushed, i + 1) - gap);
	}
	return pushed.map(brnSliderFixed);
}

function swapped(
	candidate: readonly number[],
	pressed: number,
	target: number,
	next: number,
	clampedPressed: number,
	bounds: BrnSliderBounds,
	initial: readonly number[],
): BrnSliderCollisionResult {
	const gap = bounds.step * bounds.minSteps;
	const restore = initial.slice(0, candidate.length);
	restore[pressed] = clampedPressed;
	const targetValue = target > pressed ? Math.max(next, at(candidate, target)) : Math.min(next, at(candidate, target));
	const adjusted = brnSliderPushed(candidate, target, targetValue, bounds, restore);
	const before = adjusted[pressed - 1];
	const after = adjusted[pressed + 1];
	const low = Math.max(before === undefined ? bounds.min : before + gap, bounds.min + pressed * gap);
	const high = Math.min(
		after === undefined ? bounds.max : after - gap,
		bounds.max - (adjusted.length - 1 - pressed) * gap,
	);
	adjusted[pressed] = brnSliderFixed(brnSliderClamp(clampedPressed, low, high));
	return { value: adjusted, thumbIndex: target, swapped: true };
}

function targetOf(values: readonly number[], pressed: number, next: number): number {
	const value = at(values, pressed);
	const before = values[pressed - 1];
	const after = values[pressed + 1];
	if (next > value && after !== undefined && next >= after - SWAP_EPSILON) return pressed + 1;
	if (next < value && before !== undefined && next <= before + SWAP_EPSILON) return pressed - 1;
	return pressed;
}

export function brnSliderCollision(
	behavior: BrnSliderThumbCollision,
	values: readonly number[],
	initial: readonly number[],
	pressed: number,
	next: number,
	bounds: BrnSliderBounds,
): BrnSliderCollisionResult {
	if (values.length < 2) return { value: next, thumbIndex: 0, swapped: false };
	switch (behavior) {
		case 'push': {
			return { value: brnSliderPushed(values, pressed, next, bounds), thumbIndex: pressed, swapped: false };
		}
		case 'swap':
		case 'none': {
			const gap = bounds.step * bounds.minSteps;
			const before = values[pressed - 1];
			const after = values[pressed + 1];
			const low = before === undefined ? bounds.min : before + gap;
			const high = after === undefined ? bounds.max : after - gap;
			const clampedPressed = brnSliderFixed(brnSliderClamp(next, low, high));
			const candidate = values.slice();
			candidate[pressed] = clampedPressed;
			const target = behavior === 'swap' ? targetOf(values, pressed, next) : pressed;
			if (target === pressed) return { value: candidate, thumbIndex: pressed, swapped: false };
			return swapped(candidate, pressed, target, next, clampedPressed, bounds, initial);
		}
	}
}
