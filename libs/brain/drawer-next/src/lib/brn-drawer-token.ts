import { InjectionToken, type OutputEmitterRef, type Signal, inject } from '@angular/core';
import type { BrnPx, BrnTimeCommand, BrnTimeExecutor } from '@spartan-ng/brain/core';
import type { BrnPxPoint } from '@spartan-ng/brain/core/pure';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import type { BrnDrawerState, BrnDrawerSwipeCloseAnswer, BrnDrawerSwipeDirection } from './model/brn-drawer-model';
import type { BrnDrawerNestedReport } from './model/brn-drawer-nesting';
import type { BrnDrawerProgramEvent } from './model/brn-drawer-program';
import type { BrnDrawerVisual } from './model/brn-drawer-provider';
import type { BrnDrawerSnapPoint } from './model/brn-drawer-snap-points';
import type { BrnDrawerSwipeAreaEvent } from './model/brn-drawer-swipe-area';
import type { BrnDrawerSwipeAreasState } from './model/brn-drawer-swipe-areas';
import type { BrnDrawerSwipeDriver } from './model/brn-drawer-swipe-driver';
import type { BrnDrawerTouchEvent } from './model/brn-drawer-touch-model';

export type BrnDrawerSnapPointChangeReason = BrnPopoverChangeDetails['reason'];

export interface BrnDrawerSnapPointChangeDetails {
	readonly snapPoint: BrnDrawerSnapPoint | null;
	readonly reason: BrnDrawerSnapPointChangeReason;
	readonly event: Event;
	cancel(): void;
}

export type BrnDrawerTimeCommand = Extract<BrnTimeCommand<'open-input'>, { readonly type: 'after-frame' }>;

export interface BrnDrawerRunTarget {
	readonly time: BrnTimeExecutor<BrnDrawerTimeCommand>;
	readonly snapPointChange: OutputEmitterRef<BrnDrawerSnapPoint | null>;
	readonly snapPointChangeDetails: OutputEmitterRef<BrnDrawerSnapPointChangeDetails>;
	popup(): HTMLElement | null;
	requestSwipeClose(): BrnDrawerSwipeCloseAnswer;
	readonly touch: { listen(): void; unlisten(): void };
	send(event: BrnDrawerProgramEvent): void;
}

export interface BrnDrawerRootRef {
	readonly state: Signal<BrnDrawerState>;
	readonly swipeDirection: Signal<BrnDrawerSwipeDirection>;
	readonly activeSnapPoint: Signal<BrnDrawerSnapPoint | null>;
	readonly swiping: Signal<boolean>;
	readonly swipeMovement: Signal<BrnPxPoint>;
	readonly snapPointOffset: Signal<BrnPx>;
	readonly swipeProgress: Signal<number>;
	readonly swipeDismissed: Signal<boolean>;
	readonly swipeStrength: Signal<number>;
	readonly nested: boolean;
	readonly nestedCount: Signal<number>;
	readonly nestedPresent: Signal<boolean>;
	readonly nestedSwiping: Signal<boolean>;
	readonly nestedSwipeProgress: Signal<number>;
	readonly relayedSwipeProgress: Signal<number>;
	readonly swipingWithProgress: Signal<boolean>;
	readonly popupHeight: Signal<number>;
	readonly frontmostHeight: Signal<number>;
	readonly visual: Signal<BrnDrawerVisual>;
	readonly swipeAreas: Signal<BrnDrawerSwipeAreasState>;
	readonly swipeDriver: Signal<BrnDrawerSwipeDriver>;
	send(event: BrnDrawerProgramEvent): void;
	sendSwipeArea(event: BrnDrawerSwipeAreaEvent): void;
	sendTouch(event: BrnDrawerTouchEvent): void;
	attachNestedDrawer(child: BrnDrawerRootRef): BrnDrawerNestedReport;
}

export type BrnDrawerPart = 'Viewport' | 'Backdrop' | 'Popup' | 'Content' | 'SwipeArea' | 'VirtualKeyboardProvider';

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
