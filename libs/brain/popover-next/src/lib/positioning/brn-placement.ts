import type { BrnSide } from '@spartan-ng/brain/core';

export type { BrnSide };
export type BrnLogicalSide = 'inline-start' | 'inline-end';
export type BrnSideSetting = BrnSide | BrnLogicalSide;
export type BrnAlign = 'start' | 'center' | 'end';
export type BrnSideCollision = 'flip' | 'shift' | 'none';
export type BrnAlignCollision = 'flip' | 'shift' | 'none';
export type BrnFallbackAxisSide = 'start' | 'end' | 'none';

export interface BrnOffsetData {
	readonly side: BrnSideSetting;
	readonly align: BrnAlign;
	readonly anchor: { readonly width: number; readonly height: number };
	readonly positioner: { readonly width: number; readonly height: number };
}

export type BrnOffset = number | ((data: BrnOffsetData) => number);

export interface BrnPhysicalPlacement {
	readonly side: BrnSide;
	readonly align: BrnAlign;
}

export interface BrnPlacement {
	readonly side: BrnSideSetting;
	readonly physicalSide: BrnSide;
	readonly align: BrnAlign;
}

export interface BrnSideNaming {
	readonly requested: BrnSideSetting;
	readonly rtl: boolean;
}

export function brnPhysicalSide(side: BrnSideSetting, rtl: boolean): BrnSide {
	switch (side) {
		case 'inline-start': {
			return rtl ? 'right' : 'left';
		}
		case 'inline-end': {
			return rtl ? 'left' : 'right';
		}
		case 'top':
		case 'right':
		case 'bottom':
		case 'left': {
			return side;
		}
	}
}

function brnRequestedLogical(side: BrnSideSetting): boolean {
	switch (side) {
		case 'inline-start':
		case 'inline-end': {
			return true;
		}
		case 'top':
		case 'right':
		case 'bottom':
		case 'left': {
			return false;
		}
	}
}

export function brnRenderedSide(rendered: BrnSide, naming: BrnSideNaming): BrnSideSetting {
	if (!brnRequestedLogical(naming.requested)) return rendered;
	switch (rendered) {
		case 'top':
		case 'bottom': {
			return rendered;
		}
		case 'right': {
			return naming.rtl ? 'inline-start' : 'inline-end';
		}
		case 'left': {
			return naming.rtl ? 'inline-end' : 'inline-start';
		}
	}
}

export function brnRenderedPlacement(physical: BrnPhysicalPlacement, naming: BrnSideNaming): BrnPlacement {
	return { side: brnRenderedSide(physical.side, naming), physicalSide: physical.side, align: physical.align };
}
