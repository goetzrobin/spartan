import type { BrnPx } from '@spartan-ng/brain/core';

export function brnPixels(value: number): BrnPx {
	if (!Number.isFinite(value)) throw new RangeError(`a pixel value must be a finite number, got ${value}`);
	return value as BrnPx;
}
