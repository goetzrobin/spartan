import type { BrnMs, BrnPx } from '@spartan-ng/brain/core';

export function brnToastMs(value: number): BrnMs {
	if (!Number.isFinite(value) || value < 0) {
		throw new RangeError(
			`BrnToast: a duration must be a finite number of milliseconds >= 0, got ${value}. ` +
				'The toast keeps its timers in milliseconds. ' +
				'Fix: pass a finite number `>= 0`, such as `5000`.',
		);
	}
	return value as BrnMs;
}

export function brnToastPx(value: number): BrnPx {
	if (!Number.isFinite(value)) {
		throw new RangeError(
			`BrnToast: a height must be a finite number of pixels, got ${value}. ` +
				'The toast stacks its toasts by their measured heights. ' +
				'Fix: pass a finite number of pixels, such as `48`.',
		);
	}
	return value as BrnPx;
}
