export type BrnSide = 'top' | 'right' | 'bottom' | 'left';
export type BrnAlign = 'start' | 'center' | 'end';
export type BrnSideCollision = 'flip' | 'none';
export type BrnAlignCollision = 'flip' | 'shift' | 'none';

export interface BrnPlacement {
	readonly side: BrnSide;
	readonly align: BrnAlign;
}
