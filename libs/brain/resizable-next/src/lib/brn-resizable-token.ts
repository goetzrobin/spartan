import { InjectionToken, type OutputEmitterRef, type Signal } from '@angular/core';
import type { BrnProgramOutcome } from '@spartan-ng/brain/core';
import type { BrnPanelResize } from './brn-resizable-panel';
import type { BrnLayout } from './model/brn-resizable-layout';
import type {
	BrnElementOffset,
	BrnGroupOptions,
	BrnResizableContext,
	BrnResizableEvent,
	BrnResizableResult,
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

export type BrnResizableOutcome = BrnProgramOutcome<BrnResizableResult>;

export type BrnSetLayoutResult =
	| { readonly kind: 'applied'; readonly layout: BrnLayout }
	| { readonly kind: 'queued' }
	| { readonly kind: 'disposed' };

export interface BrnResizableGroupRef {
	readonly groupId: Signal<string>;
	readonly options: Signal<BrnGroupOptions>;
	readonly state: Signal<BrnResizableState<BrnResizablePanelRef, BrnResizableHandleRef>>;
	readonly context: Signal<BrnResizableContext<BrnResizableHandleRef>>;
	send(event: BrnResizableEvent<BrnResizablePanelRef, BrnResizableHandleRef>): BrnResizableOutcome;
	offsetsWith(panel: BrnResizablePanelRef): readonly BrnElementOffset<BrnResizablePanelRef>[];
	separationOf(handle: BrnResizableHandleRef): BrnSeparation<BrnResizablePanelRef, BrnResizableHandleRef> | null;
}

export function brnConsumed(outcome: BrnResizableOutcome): boolean {
	switch (outcome.kind) {
		case 'queued':
		case 'disposed': {
			return false;
		}
		case 'stepped': {
			return outcome.result.decision === 'consumed';
		}
	}
}

export const BRN_RESIZABLE_GROUP = new InjectionToken<BrnResizableGroupRef>('BrnResizableGroup');
