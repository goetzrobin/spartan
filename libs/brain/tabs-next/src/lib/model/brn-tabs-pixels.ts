import type { BrnPx } from '@spartan-ng/brain/core';

export function brnTabsPixels(value: number): BrnPx {
	if (!Number.isFinite(value)) throw new RangeError(`brnTabsPixels: a pixel offset must be finite, got ${value}`);
	return value as BrnPx;
}
