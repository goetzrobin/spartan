import { InjectionToken, type Signal } from '@angular/core';
import type { BrnPx } from '@spartan-ng/brain/core';
import type { BrnCursorLimit } from './model/brn-resizable-cursor';
import type { BrnLayout, BrnPanelConstraints, BrnSeparatorAria } from './model/brn-resizable-layout';
import type {
	BrnOrientation,
	BrnPivots,
	BrnResizableCommand,
	BrnResizableEvent,
	BrnResizableState,
	BrnSeparatorState,
} from './model/brn-resizable-model';
import type { BrnSizeContext } from './model/brn-resizable-units';

export interface BrnResizablePanelRef {
	readonly element: HTMLElement;
	readonly panelId: Signal<string>;
}

export interface BrnResizableHandleRef {
	readonly element: HTMLElement;
	readonly disabled: Signal<boolean>;
}

export interface BrnResizableGroupRef {
	readonly groupId: Signal<string>;
	readonly orientation: Signal<BrnOrientation>;
	readonly disabled: Signal<boolean>;
	readonly disableCursor: Signal<boolean>;
	readonly state: Signal<BrnResizableState<BrnResizablePanelRef, BrnResizableHandleRef>>;
	readonly currentLayout: Signal<BrnLayout>;
	readonly constraints: Signal<readonly BrnPanelConstraints[]>;
	readonly handles: Signal<readonly BrnResizableHandleRef[]>;
	readonly inertHandles: Signal<readonly BrnResizableHandleRef[]>;
	send(
		event: BrnResizableEvent<BrnResizablePanelRef, BrnResizableHandleRef>,
	): readonly BrnResizableCommand<BrnResizableHandleRef>[];
	panelIndex(panel: BrnResizablePanelRef): number;
	explicitPanelId(index: number): boolean;
	pivots(handle: BrnResizableHandleRef): BrnPivots;
	separatorAria(handle: BrnResizableHandleRef): BrnSeparatorAria | null;
	separatorState(handle: BrnResizableHandleRef): BrnSeparatorState;
	cursorLimit(): BrnCursorLimit;
	position(event: PointerEvent): BrnPx;
	sizeContext(element: HTMLElement): BrnSizeContext;
}

export const BRN_RESIZABLE_GROUP = new InjectionToken<BrnResizableGroupRef>('BrnResizableGroup');
