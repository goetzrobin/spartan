import type { BrnOrientation, BrnTextDirection } from '@spartan-ng/brain/core';
import { BRN_SLIDER_HIDDEN_STYLE, type BrnSliderStyle } from './model/brn-slider-views';

const THUMB_SELECTOR = '[data-brn-slider-thumb]';

export function brnSliderThumbPosition(root: HTMLElement, thumb: HTMLElement): number {
	return Array.from(root.querySelectorAll<HTMLElement>(THUMB_SELECTOR)).indexOf(thumb);
}

function writingModeOf(orientation: BrnOrientation, direction: BrnTextDirection): string | null {
	if (orientation === 'horizontal') return null;
	return direction === 'rtl' ? 'vertical-rl' : 'vertical-lr';
}

export function brnSliderInputStyle(orientation: BrnOrientation, direction: BrnTextDirection): BrnSliderStyle {
	return {
		...BRN_SLIDER_HIDDEN_STYLE,
		top: '0',
		left: '0',
		margin: '0',
		width: '100%',
		height: '100%',
		'writing-mode': writingModeOf(orientation, direction),
	};
}
