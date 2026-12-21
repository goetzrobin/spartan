import type { SimpleChange } from '@angular/core';
import type { BrnInitialEntry } from './brn-popover-behavior-api';
import { type BrnTriggerChoice, brnChangedLater, brnControlledTrigger } from './brn-popover-inputs';
import type { BrnPopoverEvent, BrnTriggerId, BrnTriggerTarget } from './model/brn-popover-model';

interface BrnObservedInputs extends BrnTriggerChoice {
	open(): boolean | undefined;
	suspended(): boolean;
	readonly parts: BrnTriggerChoice['parts'] & { triggerTarget(trigger: BrnTriggerId | null): BrnTriggerTarget };
}

interface BrnObservedChanges {
	readonly open?: SimpleChange;
	readonly suspended?: SimpleChange;
	readonly triggerId?: SimpleChange;
}

interface BrnCreatedInputs {
	open(): boolean | undefined;
	readonly behavior: { initialEntry(): BrnInitialEntry };
}

export function brnInitialOpenInput(
	popover: BrnCreatedInputs,
): () => Extract<BrnPopoverEvent, { type: 'open-input-initial' }> {
	const entry = popover.behavior.initialEntry();
	return () => ({ type: 'open-input-initial', open: popover.open() === true, entry });
}

export type BrnObservedInputEvent = Extract<
	BrnPopoverEvent,
	{ type: 'open-input' | 'suspended-input' | 'trigger-id-input' }
>;

export interface BrnObservedInputEvents {
	readonly now: readonly BrnObservedInputEvent[];
	readonly afterRender: readonly (() => BrnObservedInputEvent)[];
}

export function brnObservedInputEvents(
	popover: BrnObservedInputs,
	changes: BrnObservedChanges,
): BrnObservedInputEvents {
	const open = popover.open();
	const asked: BrnObservedInputEvent[] =
		brnChangedLater(changes.open) && open !== undefined ? [{ type: 'open-input', open }] : [];
	const moved: BrnObservedInputEvent[] = brnChangedLater(changes.triggerId)
		? [{ type: 'trigger-id-input', target: popover.parts.triggerTarget(brnControlledTrigger(popover)) }]
		: [];
	if (!brnChangedLater(changes.suspended)) return { now: [...asked, ...moved], afterRender: [] };
	if (!popover.suspended()) {
		return { now: [{ type: 'suspended-input', suspended: false }, ...asked, ...moved], afterRender: [] };
	}
	const suspend = (): BrnObservedInputEvent => ({ type: 'suspended-input', suspended: popover.suspended() });
	if (asked.length === 0 || open === false) return { now: [...asked, ...moved], afterRender: [suspend] };
	return { now: moved, afterRender: [suspend, () => ({ type: 'open-input', open: popover.open() === true })] };
}
