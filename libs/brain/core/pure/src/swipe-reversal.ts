import { type BrnPx, brnPx } from './brn-units';
import type { BrnActivationDirection } from './transition-vocabulary';

export const BRN_SWIPE_REVERSAL_DISTANCE: BrnPx = brnPx(10);

export function brnSwipeTurnedAt(from: BrnPx, position: BrnPx, movement: number): BrnPx {
	return (movement < 0 && position > from) || (movement > 0 && position < from) ? position : from;
}

export function brnSwipeReversed(
	directions: readonly BrnActivationDirection[],
	firstTravel: number,
	travelSinceTurn: number,
): boolean {
	return (
		!(directions.includes('left') && directions.includes('right')) &&
		!(directions.includes('up') && directions.includes('down')) &&
		firstTravel - travelSinceTurn >= BRN_SWIPE_REVERSAL_DISTANCE
	);
}
