import type { BrnPx } from '@spartan-ng/brain/core';
import type { BrnToastContext, BrnToastEntry, BrnToastState } from './brn-toast-model';
import { brnToastExpandedBy, brnToastHolds, brnToastTimersPaused } from './brn-toast-timers';
import { brnToastPx } from './brn-toast-units';

export interface BrnToastPlacement {
	readonly id: string;
	readonly domIndex: number;
	readonly visibleIndex: number;
	readonly offsetY: BrnPx;
	readonly limited: boolean;
}

export function brnToastList<Data>(state: BrnToastState<Data>): readonly BrnToastEntry<Data>[] {
	switch (state.kind) {
		case 'live': {
			return state.toasts;
		}
		case 'destroyed': {
			return [];
		}
	}
}

export function brnToastPlacements(
	state: BrnToastState<unknown>,
	context: BrnToastContext,
): readonly BrnToastPlacement[] {
	return brnToastList(state).reduce<{
		readonly placements: readonly BrnToastPlacement[];
		readonly offset: BrnPx;
		readonly visible: number;
	}>(
		(acc, toast, domIndex) => {
			const ending = toast.phase === 'ending';
			const placement: BrnToastPlacement = {
				id: toast.id,
				domIndex,
				visibleIndex: ending ? -1 : acc.visible,
				offsetY: acc.offset,
				limited: !ending && acc.visible >= context.limit,
			};
			return {
				placements: [...acc.placements, placement],
				offset: brnToastPx(acc.offset + toast.height),
				visible: ending ? acc.visible : acc.visible + 1,
			};
		},
		{ placements: [], offset: brnToastPx(0), visible: 0 },
	).placements;
}

export function brnToastExpanded(state: BrnToastState<unknown>): boolean {
	switch (state.kind) {
		case 'live': {
			return brnToastExpandedBy(state);
		}
		case 'destroyed': {
			return false;
		}
	}
}

export function brnToastFocused(state: BrnToastState<unknown>): boolean {
	switch (state.kind) {
		case 'live': {
			return brnToastHolds(state.focus);
		}
		case 'destroyed': {
			return false;
		}
	}
}

export function brnToastExpandedOrOutOfFocus(state: BrnToastState<unknown>): boolean {
	switch (state.kind) {
		case 'live': {
			return brnToastTimersPaused(state);
		}
		case 'destroyed': {
			return false;
		}
	}
}

export function brnToastHasHighPriority(state: BrnToastState<unknown>): boolean {
	return brnToastList(state).some((toast) => toast.phase !== 'ending' && toast.content.priority === 'high');
}
