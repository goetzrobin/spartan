import { type ExistingProvider, inject, InjectionToken, type Type } from '@angular/core';
import { brnMs, type BrnProgramOutcome } from '@spartan-ng/brain/core';
import type { BrnCollapsible } from './brn-collapsible';
import type {
	BrnCollapsibleChangeReason,
	BrnCollapsibleCommand,
	BrnCollapsibleEvent,
	BrnCollapsibleState,
} from './model/brn-collapsible-model';

export interface BrnCollapsiblePanelRef {
	readonly element: HTMLElement;
	readonly presence: BrnCollapsiblePresenceRef | null;
}

export interface BrnCollapsiblePresenceRef {
	mount(): void;
	unmount(): void;
}

export type BrnCollapsibleMachine = BrnCollapsibleState<BrnCollapsiblePanelRef, BrnCollapsiblePresenceRef, Event>;
export type BrnCollapsibleMessage = BrnCollapsibleEvent<BrnCollapsiblePanelRef, BrnCollapsiblePresenceRef, Event>;
export type BrnCollapsibleEffect = BrnCollapsibleCommand<BrnCollapsiblePanelRef, BrnCollapsiblePresenceRef, Event>;
export type BrnCollapsibleOutcome = BrnProgramOutcome<null>;

export const BRN_COLLAPSIBLE_REVEAL_DECISION_DELAY = brnMs(0);

export type BrnCollapsibleDataState = 'open' | 'closed';

export interface BrnCollapsibleChangeDetails {
	readonly open: boolean;
	readonly reason: BrnCollapsibleChangeReason;
	readonly event: Event;
	cancel(): void;
}

export const BRN_COLLAPSIBLE = new InjectionToken<BrnCollapsible>('BRN_COLLAPSIBLE');

export function injectBrnCollapsible(): BrnCollapsible | null {
	return inject(BRN_COLLAPSIBLE, { optional: true });
}

export function provideBrnCollapsible(collapsible: Type<BrnCollapsible>): ExistingProvider {
	return { provide: BRN_COLLAPSIBLE, useExisting: collapsible };
}

export function brnCollapsibleParent(part: string): BrnCollapsible {
	const collapsible = injectBrnCollapsible();
	if (collapsible === null) {
		throw new Error(
			`Collapsible ${part} directive can only be used inside a brn-collapsible element. It reads its open state from that element. Fix: wrap it in \`<brn-collapsible>\` or an element with \`brnCollapsible\`.`,
		);
	}
	return collapsible;
}
