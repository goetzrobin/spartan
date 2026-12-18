import type { BrnPx } from '@spartan-ng/brain/core';

export function brnScrollAreaPixels(value: number): BrnPx {
	if (!Number.isFinite(value)) {
		throw new RangeError(
			`BrnScrollArea: a pixel value must be a finite number, got ${value}. ` +
				'The scroll area sizes and moves its thumbs in pixels. ' +
				'Fix: pass a finite number of pixels, such as `16`.',
		);
	}
	return value as BrnPx;
}

export const BRN_SCROLL_AREA_ZERO: BrnPx = brnScrollAreaPixels(0);
