export type BrnSide = 'top' | 'right' | 'bottom' | 'left';
export type BrnLogicalSide = 'inline-start' | 'inline-end';
export type BrnSideSetting = BrnSide | BrnLogicalSide;
export type BrnAlign = 'start' | 'center' | 'end';
export type BrnSideCollision = 'flip' | 'shift' | 'none';
export type BrnAlignCollision = 'flip' | 'shift' | 'none';
export type BrnFallbackAxisSide = 'start' | 'end' | 'none';

export interface BrnOffsetData {
	readonly side: BrnSide;
	readonly align: BrnAlign;
	readonly anchor: { readonly width: number; readonly height: number };
	readonly positioner: { readonly width: number; readonly height: number };
}

export type BrnOffset = number | ((data: BrnOffsetData) => number);

export interface BrnPlacement {
	readonly side: BrnSide;
	readonly align: BrnAlign;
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
