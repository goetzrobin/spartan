export type BrnSide = 'top' | 'right' | 'bottom' | 'left';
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
