import type {
	BrnAccordionContext,
	BrnAccordionEntry,
	BrnAccordionPanelState,
	BrnAccordionRefs,
	BrnAccordionState,
	BrnAccordionValue,
} from './brn-accordion-model';

export const BRN_ACCORDION_NO_INDEX = -1;
const NO_VALUE: BrnAccordionValue = [];

export function brnAccordionValueOf<R extends BrnAccordionRefs>(state: BrnAccordionState<R>): BrnAccordionValue {
	return state.kind === 'destroyed' ? NO_VALUE : state.value;
}

export function brnAccordionEntryOf<R extends BrnAccordionRefs>(
	state: BrnAccordionState<R>,
	item: R['item'],
): BrnAccordionEntry<R> | null {
	if (state.kind === 'destroyed') return null;
	return state.entries.find((entry) => entry.item === item) ?? null;
}

export function brnAccordionIndexOf<R extends BrnAccordionRefs>(state: BrnAccordionState<R>, item: R['item']): number {
	if (state.kind === 'destroyed') return BRN_ACCORDION_NO_INDEX;
	return state.entries.findIndex((entry) => entry.item === item);
}

export function brnAccordionHolds(value: BrnAccordionValue, itemValue: unknown): boolean {
	return value.includes(itemValue);
}

export function brnAccordionItemOpen<R extends BrnAccordionRefs>(
	state: BrnAccordionState<R>,
	item: R['item'],
): boolean {
	const entry = brnAccordionEntryOf(state, item);
	return entry !== null && brnAccordionHolds(brnAccordionValueOf(state), entry.value);
}

export function brnAccordionAnyOpen<R extends BrnAccordionRefs>(state: BrnAccordionState<R>): boolean {
	if (state.kind === 'destroyed') return false;
	return state.entries.some((entry) => brnAccordionHolds(state.value, entry.value));
}

export function brnAccordionLocks(open: boolean, context: BrnAccordionContext): boolean {
	return open && !context.multiple && !context.collapsible;
}

export function brnAccordionItemLocked<R extends BrnAccordionRefs>(
	state: BrnAccordionState<R>,
	item: R['item'],
	context: BrnAccordionContext,
): boolean {
	return brnAccordionLocks(brnAccordionItemOpen(state, item), context);
}

export function brnAccordionPanelOf<R extends BrnAccordionRefs>(
	state: BrnAccordionState<R>,
	item: R['item'],
): BrnAccordionPanelState<R> | null {
	return brnAccordionEntryOf(state, item)?.panel ?? null;
}

export function brnAccordionTriggerId<R extends BrnAccordionRefs>(
	state: BrnAccordionState<R>,
	item: R['item'],
	defaultId: string,
): string | null {
	const entry = brnAccordionEntryOf(state, item);
	if (entry === null) return defaultId;
	switch (entry.trigger.kind) {
		case 'unregistered': {
			return defaultId;
		}
		case 'attached': {
			return entry.trigger.id ?? defaultId;
		}
		case 'detached': {
			return null;
		}
	}
}
