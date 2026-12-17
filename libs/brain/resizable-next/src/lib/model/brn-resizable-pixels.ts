import type { BrnPx } from '@spartan-ng/brain/core';

export function brnPixels(value: number): BrnPx {
	if (!Number.isFinite(value)) {
		throw new RangeError(
			`BrnResizable: a pixel value must be a finite number, got ${value}. ` +
				'A size that is not finite cannot be laid out. ' +
				'Fix: pass a finite number of pixels, such as `240`.',
		);
	}
	return value as BrnPx;
}
