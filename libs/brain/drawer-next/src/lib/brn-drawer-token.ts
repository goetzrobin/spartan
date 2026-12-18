import { InjectionToken, type OutputEmitterRef, type Signal, inject } from '@angular/core';
import type { BrnPx } from '@spartan-ng/brain/core';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import type { BrnDrawerPoint } from './model/brn-drawer-gesture';
import type { BrnDrawerSwipeDirection } from './model/brn-drawer-model';
import type { BrnDrawerProgramEvent } from './model/brn-drawer-program';
import type { BrnDrawerSnapPoint } from './model/brn-drawer-snap-points';

export type BrnDrawerSnapPointChangeReason = BrnPopoverChangeDetails['reason'];

export interface BrnDrawerSnapPointChangeDetails {
	readonly snapPoint: BrnDrawerSnapPoint | null;
	readonly reason: BrnDrawerSnapPointChangeReason;
	readonly event: Event;
	cancel(): void;
}

export interface BrnDrawerRunTarget {
	readonly snapPointChange: OutputEmitterRef<BrnDrawerSnapPoint | null>;
	readonly snapPointChangeDetails: OutputEmitterRef<BrnDrawerSnapPointChangeDetails>;
	popup(): HTMLElement | null;
	closeReason(): BrnDrawerSnapPointChangeReason;
	requestSwipeClose(): BrnDrawerSwipeCloseAnswer;
	afterRender(then: () => void): void;
	stillOpen(): boolean;
	send(event: BrnDrawerProgramEvent): void;
}

export type BrnDrawerSwipeCloseAnswer = 'closing' | 'refused' | 'waits-for-parent';

export interface BrnDrawerRootRef {
	readonly swipeDirection: Signal<BrnDrawerSwipeDirection>;
	readonly activeSnapPoint: Signal<BrnDrawerSnapPoint | null>;
	readonly swiping: Signal<boolean>;
	readonly swipeMovement: Signal<BrnDrawerPoint>;
	readonly snapPointOffset: Signal<BrnPx>;
	readonly swipeProgress: Signal<number>;
	readonly swipeDismissed: Signal<boolean>;
	readonly swipeStrength: Signal<number>;
	readonly nested: boolean;
	readonly nestedCount: Signal<number>;
	send(event: BrnDrawerProgramEvent): void;
}

export type BrnDrawerPart = 'Viewport' | 'Backdrop' | 'Popup' | 'Content';

export const BRN_DRAWER_ROOT = new InjectionToken<BrnDrawerRootRef>('BrnDrawer');

export function injectBrnDrawerRoot(part: BrnDrawerPart): BrnDrawerRootRef {
	const root = inject(BRN_DRAWER_ROOT, { optional: true });
	if (root === null) {
		throw new Error(
			`BrnDrawer: brnDrawer${part} is not inside a brnDrawer. ` +
				'Drawer parts read the swipe and the snap point from their drawer. ' +
				`Fix: place \`brnDrawer${part}\` within an element that has \`brnDrawer\`.`,
		);
	}
	return root;
}
