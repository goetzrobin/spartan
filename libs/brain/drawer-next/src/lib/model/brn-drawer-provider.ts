import type { BrnDrawerContext, BrnDrawerState } from './brn-drawer-model';
import { type BrnDrawerSwipeDriver, brnDrawerDriverOpenProgress } from './brn-drawer-swipe-driver';

export interface BrnDrawerVisual {
	readonly swipeProgress: number;
	readonly frontmostHeight: number;
}

export const BRN_DRAWER_NO_VISUAL: BrnDrawerVisual = { swipeProgress: 0, frontmostHeight: 0 };

function finite(value: number): number {
	return Number.isFinite(value) ? value : 0;
}

export function brnDrawerOwnVisual(
	state: BrnDrawerState,
	context: BrnDrawerContext,
	inactive: boolean,
	frontmostHeight: number,
	driver: BrnDrawerSwipeDriver,
): BrnDrawerVisual {
	if (inactive || state.kind === 'destroyed') {
		return BRN_DRAWER_NO_VISUAL;
	}
	const swipeProgress = brnDrawerDriverOpenProgress(driver, state, context, true);
	return { swipeProgress, frontmostHeight: swipeProgress > 0 ? finite(frontmostHeight) : 0 };
}

export function brnDrawerCombinedVisual(visuals: readonly BrnDrawerVisual[]): BrnDrawerVisual {
	return visuals.reduce<BrnDrawerVisual>(
		(combined, visual) => ({
			swipeProgress: Math.max(combined.swipeProgress, finite(visual.swipeProgress)),
			frontmostHeight: Math.max(combined.frontmostHeight, finite(visual.frontmostHeight)),
		}),
		BRN_DRAWER_NO_VISUAL,
	);
}
