import { InjectionToken, type OutputEmitterRef, type Signal } from '@angular/core';
import type { BrnProgramOutcome } from '@spartan-ng/brain/core';
import type { BrnPanelResize } from './brn-resizable-panel';
import type { BrnLayout } from './model/brn-resizable-layout';
import type {
	BrnElementOffset,
	BrnOrientation,
	BrnResizableContext,
	BrnResizableDecision,
	BrnResizableEvent,
	BrnResizableState,
	BrnSeparation,
} from './model/brn-resizable-model';
import type { BrnPanelInputs } from './model/brn-resizable-units';

export interface BrnResizablePanelRef {
	readonly element: HTMLElement;
	readonly panelId: Signal<string>;
	readonly inputs: Signal<BrnPanelInputs>;
	readonly explicitId: Signal<boolean>;
	readonly resized: OutputEmitterRef<BrnPanelResize>;
}

export interface BrnResizableHandleRef {
	readonly element: HTMLElement;
	readonly disabled: Signal<boolean>;
}

export type BrnResizableOutcome = BrnProgramOutcome<BrnResizableDecision>;

export type BrnSetLayoutResult = { readonly kind: 'applied'; readonly layout: BrnLayout } | { readonly kind: 'queued' };

export interface BrnResizableGroupRef {
	readonly groupId: Signal<string>;
	readonly orientation: Signal<BrnOrientation>;
	readonly disabled: Signal<boolean>;
	readonly state: Signal<BrnResizableState<BrnResizablePanelRef, BrnResizableHandleRef>>;
	readonly context: Signal<BrnResizableContext<BrnResizableHandleRef>>;
	send(event: BrnResizableEvent<BrnResizablePanelRef, BrnResizableHandleRef>): BrnResizableOutcome;
	offsetsWith(panel: BrnResizablePanelRef): readonly BrnElementOffset<BrnResizablePanelRef>[];
	separationOf(handle: BrnResizableHandleRef): BrnSeparation<BrnResizablePanelRef, BrnResizableHandleRef> | null;
}

export function brnConsumed(outcome: BrnResizableOutcome): boolean {
	switch (outcome.kind) {
		case 'queued': {
			return false;
		}
		case 'stepped': {
			return outcome.result === 'consumed';
		}
	}
}

export const BRN_RESIZABLE_GROUP = new InjectionToken<BrnResizableGroupRef>('BrnResizableGroup');
