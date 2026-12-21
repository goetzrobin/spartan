import { type BrnPx, brnPx } from './brn-units';

export type BrnPointerReversal = 'ignored' | 'closes';

export type BrnTravelSide = 'top' | 'bottom' | 'left' | 'right';

export interface BrnTravelPoint {
	readonly x: number;
	readonly y: number;
}

export const BRN_POINTER_REVERSAL_PX: BrnPx = brnPx(2);

export function brnPointerReversed(toward: BrnTravelSide, last: BrnTravelPoint, point: BrnTravelPoint): boolean {
	switch (toward) {
		case 'top': {
			return point.y - last.y > BRN_POINTER_REVERSAL_PX;
		}
		case 'bottom': {
			return last.y - point.y > BRN_POINTER_REVERSAL_PX;
		}
		case 'left': {
			return point.x - last.x > BRN_POINTER_REVERSAL_PX;
		}
		case 'right': {
			return last.x - point.x > BRN_POINTER_REVERSAL_PX;
		}
	}
}
