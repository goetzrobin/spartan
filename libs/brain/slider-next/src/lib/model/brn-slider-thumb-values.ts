import {
	type BrnSliderContext,
	type BrnSliderEvent,
	brnSliderRangeModeOf,
	type BrnSliderThumbEntry,
} from './brn-slider-model';
import {
	brnSliderInputValue,
	brnSliderKeepsDistance,
	type BrnSliderNumericValue,
	brnSliderRoundToStep,
	brnSliderStepped,
} from './brn-slider-numbers';
import { brnSliderInSteps, brnSliderShifted, brnSliderSomeDisabled } from './brn-slider-range';

type KeyPressed = Extract<BrnSliderEvent<unknown>, { readonly type: 'thumb-key-pressed' }>;
type InputChanged = Extract<BrnSliderEvent<unknown>, { readonly type: 'thumb-input-changed' }>;

export const BRN_SLIDER_NAVIGATION_KEYS: readonly string[] = [
	'ArrowUp',
	'ArrowDown',
	'ArrowLeft',
	'ArrowRight',
	'Home',
	'End',
];
export const BRN_SLIDER_PAGE_KEYS: readonly string[] = ['PageUp', 'PageDown'];

function isForward(key: string, context: BrnSliderContext): boolean {
	const vertical = context.orientation === 'vertical';
	const leftwards = (context.direction === 'rtl') !== (context.inverted && !vertical);
	const downwards = context.inverted && vertical;
	return (
		key === 'PageUp' ||
		key === (leftwards ? 'ArrowLeft' : 'ArrowRight') ||
		key === (downwards ? 'ArrowDown' : 'ArrowUp')
	);
}

function keyTarget(key: string, shift: boolean, index: number, context: BrnSliderContext): number | null {
	const { values, step, min, max, minStepsBetweenValues } = context;
	const value = values[index];
	if (value === undefined) return null;
	const range = values.length > 1;
	const gap = step * minStepsBetweenValues;
	if (key === 'End') {
		const after = values[index + 1];
		return range && after !== undefined ? after - gap : max;
	}
	if (key === 'Home') {
		const before = values[index - 1];
		return range && before !== undefined ? before + gap : min;
	}
	const forward = isForward(key, context);
	const large = shift || BRN_SLIDER_PAGE_KEYS.includes(key);
	const rounded = brnSliderRoundToStep(value, step, min);
	return brnSliderStepped(rounded, large ? context.largeStep : step, forward ? 1 : -1, min, max);
}

function keyShift(key: string, shift: boolean, context: BrnSliderContext): number {
	if (key === 'Home') return -Infinity;
	if (key === 'End') return Infinity;
	const forward = isForward(key, context);
	const size = shift || BRN_SLIDER_PAGE_KEYS.includes(key) ? context.largeStep : context.step;
	return forward ? size : -size;
}

export function brnSliderKeyValue(
	thumbs: readonly BrnSliderThumbEntry[],
	event: KeyPressed,
	context: BrnSliderContext,
): BrnSliderNumericValue | null {
	if (brnSliderRangeModeOf(context) === 'only') {
		return brnSliderSomeDisabled(thumbs)
			? null
			: brnSliderShifted(context.values, keyShift(event.key, event.shift, context), context);
	}
	const target = keyTarget(event.key, event.shift, event.index, context);
	if (target === null) return null;
	const array = context.value !== null && typeof context.value !== 'number';
	const value = brnSliderInputValue(target, event.index, context.min, context.max, array, context.values);
	return brnSliderKeepsDistance(value, context.step, context.minStepsBetweenValues) ? value : null;
}

export function brnSliderNativeValue(
	thumbs: readonly BrnSliderThumbEntry[],
	event: InputChanged,
	context: BrnSliderContext,
): BrnSliderNumericValue | null {
	const before = context.values[event.index];
	if (Number.isNaN(event.value) || before === undefined) return null;
	if (brnSliderRangeModeOf(context) === 'only') {
		return brnSliderSomeDisabled(thumbs)
			? null
			: brnSliderShifted(context.values, brnSliderInSteps(event.value - before, context), context);
	}
	const array = context.value !== null && typeof context.value !== 'number';
	const value = brnSliderInputValue(event.value, event.index, context.min, context.max, array, context.values);
	return brnSliderKeepsDistance(value, context.step, context.minStepsBetweenValues) ? value : null;
}
