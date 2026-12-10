import { type ExistingProvider, inject, InjectionToken, type Type } from '@angular/core';
import {
	type BrnCollapsiblePanelRef,
	type BrnCollapsiblePresenceRef,
	type BrnCollapsibleRunTarget,
	brnInitialCollapsibleState,
	nextBrnCollapsibleState,
} from '@spartan-ng/brain/collapsible-next';
import { brnMs, type BrnProgramOutcome } from '@spartan-ng/brain/core';
import type { BrnAccordion } from './brn-accordion';
import type { BrnAccordionItem } from './brn-accordion-item';
import type {
	BrnAccordionChangeReason,
	BrnAccordionCommand,
	BrnAccordionEvent,
	BrnAccordionPanels,
	BrnAccordionPanelState,
	BrnAccordionRefs,
	BrnAccordionState,
	BrnAccordionValue,
} from './model/brn-accordion-model';

export interface BrnAccordionItemRef {
	readonly element: HTMLElement;
	readonly panelTarget: BrnCollapsibleRunTarget;
}

export interface BrnAccordionTriggerRef {
	readonly element: HTMLElement;
}

export interface BrnAccordionLazyRef {
	render(): void;
}

export interface BrnAccordionParts extends BrnAccordionRefs {
	readonly item: BrnAccordionItemRef;
	readonly trigger: BrnAccordionTriggerRef;
	readonly panel: BrnCollapsiblePanelRef;
	readonly presence: BrnCollapsiblePresenceRef;
	readonly lazy: BrnAccordionLazyRef;
	readonly source: Event;
}

export type BrnAccordionMachine = BrnAccordionState<BrnAccordionParts>;
export type BrnAccordionMessage = BrnAccordionEvent<BrnAccordionParts>;
export type BrnAccordionEffect = BrnAccordionCommand<BrnAccordionParts>;
export type BrnAccordionPanelMachine = BrnAccordionPanelState<BrnAccordionParts>;
export type BrnAccordionOutcome = BrnProgramOutcome<null>;

export const BRN_ACCORDION_REVEAL_DECISION_DELAY = brnMs(0);

export const BRN_ACCORDION_CLOSED_PANEL: BrnAccordionPanelMachine = brnInitialCollapsibleState();

export const BRN_ACCORDION_PANELS: BrnAccordionPanels<BrnAccordionParts> = {
	initial: BRN_ACCORDION_CLOSED_PANEL,
	update: nextBrnCollapsibleState,
};

export type BrnAccordionDataState = 'open' | 'closed';

export interface BrnAccordionValueChangeDetails {
	readonly value: BrnAccordionValue;
	readonly reason: BrnAccordionChangeReason;
	readonly event: Event | null;
	cancel(): void;
}

export interface BrnAccordionItemChangeDetails {
	readonly opened: boolean;
	readonly reason: BrnAccordionChangeReason;
	readonly event: Event | null;
	cancel(): void;
}

export const BrnAccordionToken = new InjectionToken<BrnAccordion>('BrnAccordionToken');
export const BrnAccordionItemToken = new InjectionToken<BrnAccordionItem>('BrnAccordionItemToken');

export function provideBrnAccordion(accordion: Type<BrnAccordion>): ExistingProvider {
	return { provide: BrnAccordionToken, useExisting: accordion };
}

export function provideBrnAccordionItem(item: Type<BrnAccordionItem>): ExistingProvider {
	return { provide: BrnAccordionItemToken, useExisting: item };
}

export const BRN_ACCORDION_ROOT_MISSING =
	'BrnAccordion is missing. Accordion parts must be placed within an element with brnAccordion. ' +
	'Fix: wrap the part in an element with `brnAccordion`.';
export const BRN_ACCORDION_ITEM_MISSING =
	'BrnAccordionItem is missing. Accordion parts must be placed within an element with brnAccordionItem. ' +
	'Fix: wrap the part in an element with `brnAccordionItem`.';

export function injectBrnAccordion(): BrnAccordion {
	const accordion = inject(BrnAccordionToken, { optional: true });
	if (accordion === null) throw new Error(BRN_ACCORDION_ROOT_MISSING);
	return accordion;
}

export function injectBrnAccordionItem(): BrnAccordionItem {
	const item = inject(BrnAccordionItemToken, { optional: true });
	if (item === null) throw new Error(BRN_ACCORDION_ITEM_MISSING);
	return item;
}
