import type { BrnPx } from '@spartan-ng/brain/core';

export interface BrnMessageScrollerItemProbe<Part> {
	readonly part: Part;
	readonly messageId: string | null;
	readonly anchor: boolean;
	readonly top: BrnPx;
	readonly height: BrnPx;
}

export interface BrnMessageScrollerItemBox<Part> {
	readonly part: Part;
	readonly top: BrnPx;
	readonly height: BrnPx;
}

export interface BrnMessageScrollerViewportBox {
	readonly scrollTop: BrnPx;
	readonly clientHeight: BrnPx;
	readonly scrollHeight: BrnPx;
	readonly viewportHeight: BrnPx;
	readonly paddingStart: BrnPx;
	readonly paddingEnd: BrnPx;
	readonly spacerHeight: BrnPx;
}

export interface BrnMessageScrollerMeasurement<Part> extends BrnMessageScrollerViewportBox {
	readonly items: readonly BrnMessageScrollerItemBox<Part>[];
	readonly nested: readonly BrnMessageScrollerItemBox<Part>[];
}

export interface BrnMessageScrollerLayout<Part> extends BrnMessageScrollerViewportBox {
	readonly items: readonly BrnMessageScrollerItemProbe<Part>[];
	readonly nested: readonly BrnMessageScrollerItemProbe<Part>[];
}
