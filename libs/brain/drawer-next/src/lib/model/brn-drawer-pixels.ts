import type { BrnPx } from '@spartan-ng/brain/core';

export function brnDrawerPixels(value: number): BrnPx {
	if (!Number.isFinite(value)) {
		throw new RangeError(
			`BrnDrawer: a pixel value must be a finite number, got ${value}. ` +
				'The drawer measures, swipes and snaps in pixels. ' +
				'Fix: pass a finite number of pixels, such as `300`.',
		);
	}
	return value as BrnPx;
}

export const BRN_DRAWER_ZERO: BrnPx = brnDrawerPixels(0);
