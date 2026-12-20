import type { BrnPx } from '@spartan-ng/brain/core';

export type BrnSelectScrollDirection = 'up' | 'down';

export interface BrnSelectArrows {
	readonly up: boolean;
	readonly down: boolean;
}

export interface BrnSelectAutoScroll {
	readonly direction: BrnSelectScrollDirection;
	readonly arrowHeight: BrnPx;
}

export interface BrnSelectScrollMetrics {
	readonly scrollTop: BrnPx;
	readonly maxScrollTop: BrnPx;
}

export interface BrnSelectItemSpan {
	readonly top: BrnPx;
	readonly height: BrnPx;
}

export interface BrnSelectScrollMeasure extends BrnSelectScrollMetrics {
	readonly clientHeight: BrnPx;
	readonly items: readonly BrnSelectItemSpan[];
}
