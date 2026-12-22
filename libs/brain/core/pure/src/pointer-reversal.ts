import { type BrnPx, brnPx } from './brn-units';
import type { BrnPoint } from './point';
import type { BrnSide } from './side';

export const BRN_POINTER_REVERSAL_PX: BrnPx = brnPx(2);

export function brnPointerReversed(toward: BrnSide, last: BrnPoint, point: BrnPoint): boolean {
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
