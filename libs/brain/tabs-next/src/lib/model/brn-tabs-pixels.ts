import type { BrnPx } from '@spartan-ng/brain/core';

export function brnTabsPixels(value: number): BrnPx {
	if (!Number.isFinite(value)) {
		throw new RangeError(
			`brnTabsPixels: a pixel offset must be finite, got ${value}. ` +
				'An offset that is not finite cannot be scrolled to. ' +
				'Fix: pass a finite number of pixels, such as `0`.',
		);
	}
	return value as BrnPx;
}
