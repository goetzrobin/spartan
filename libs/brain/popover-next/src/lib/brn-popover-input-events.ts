import type { SimpleChange } from '@angular/core';
import type { BrnInitialEntry } from './brn-popover-behavior-api';
import { type BrnTriggerChoice, brnChangedLater, brnControlledTrigger, brnPartsSettled } from './brn-popover-inputs';
import type { BrnPopoverEvent, BrnTriggerId, BrnTriggerTarget } from './model/brn-popover-model';

interface BrnOpenInputs {
	open(): boolean | undefined;
	suspended(): boolean;
}

interface BrnObservedInputs extends BrnTriggerChoice, BrnOpenInputs {
	readonly parts: BrnTriggerChoice['parts'] & { triggerTarget(trigger: BrnTriggerId | null): BrnTriggerTarget };
}

interface BrnObservedChanges {
	readonly open?: SimpleChange;
	readonly suspended?: SimpleChange;
	readonly triggerId?: SimpleChange;
}

interface BrnCreatedInputs extends BrnOpenInputs {
	send(event: BrnPopoverEvent): void;
	readonly behavior: { initialEntry(): BrnInitialEntry };
}

function brnSendInitialOpen(popover: BrnCreatedInputs, later: { defer(event: () => BrnPopoverEvent): void }): void {
	const entry = popover.behavior.initialEntry();
	const initial = (): BrnPopoverEvent => ({ type: 'open-input-initial', open: popover.open() === true, entry });
	if (popover.suspended()) popover.send(initial());
	else later.defer(initial);
}

type BrnCreatedPopover = BrnCreatedInputs &
	Parameters<typeof brnPartsSettled>[0] & {
		defaultOpen(): boolean;
		readonly behavior: { opensByDefault(): boolean };
	};

export function brnSendCreated(popover: BrnCreatedPopover, later: { defer(event: () => BrnPopoverEvent): void }): void {
	if (popover.suspended()) popover.send(brnSuspendedInput(popover));
	const opensByDefault = popover.defaultOpen() && popover.behavior.opensByDefault();
	if (popover.open() === true) brnSendInitialOpen(popover, later);
	else if (opensByDefault) popover.send({ type: 'created-open' });
	if (popover.open() === true || opensByDefault) later.defer(brnPartsSettled(popover));
}

export type BrnObservedInputEvent = Extract<
	BrnPopoverEvent,
	{ type: 'open-input' | 'suspended-input' | 'trigger-id-input' }
>;

export function brnSuspendedInput(popover: BrnOpenInputs): Extract<BrnPopoverEvent, { type: 'suspended-input' }> {
	return { type: 'suspended-input', suspended: popover.suspended(), open: popover.open() ?? null };
}

export function brnObservedInputEvents(
	popover: BrnObservedInputs,
	changes: BrnObservedChanges,
): readonly BrnObservedInputEvent[] {
	const events: BrnObservedInputEvent[] = [];
	const open = popover.open();
	if (brnChangedLater(changes.suspended)) events.push(brnSuspendedInput(popover));
	if (brnChangedLater(changes.open) && open !== undefined) events.push({ type: 'open-input', open });
	if (brnChangedLater(changes.triggerId)) {
		events.push({ type: 'trigger-id-input', target: popover.parts.triggerTarget(brnControlledTrigger(popover)) });
	}
	return events;
}
