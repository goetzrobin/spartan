import { DestroyRef, inject } from '@angular/core';
import type { BrnFormControlRef } from '@spartan-ng/brain/form-control-next';
import { injectBrnSliderConfig } from './brn-slider-config';
import type { BrnSliderNumericValue } from './model/brn-slider-numbers';

export type BrnSliderThumbFocus = (thumb: HTMLElement) => () => void;

export function injectBrnSliderThumbFocus(
	{ focusRegions }: BrnFormControlRef<BrnSliderNumericValue | null>,
	root: HTMLElement,
): BrnSliderThumbFocus {
	switch (injectBrnSliderConfig().focusRegion) {
		case 'thumbs': {
			return (thumb) => focusRegions.register(thumb);
		}
		case 'root': {
			inject(DestroyRef).onDestroy(focusRegions.register(root));
			return () => () => undefined;
		}
	}
}
