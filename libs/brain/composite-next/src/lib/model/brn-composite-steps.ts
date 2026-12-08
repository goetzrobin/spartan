import { type BrnCompositeKeyPress, brnCompositeKeyOutcome } from './brn-composite-keys';
import {
	BRN_COMPOSITE_NO_INDEX,
	brnCompositeBlocked,
	brnCompositeFallbackIndex,
	brnCompositeMinIndex,
	brnCompositeOutOfBounds,
	brnCompositeSlotOf,
	brnCompositeSlots,
	brnCompositeSyncedIndex,
	brnCompositeViewOf,
} from './brn-composite-list';
import {
	BRN_COMPOSITE_DEFAULT_INDEX,
	BRN_COMPOSITE_UNMEASURED,
	type BrnCompositeCommand,
	type BrnCompositeContext,
	type BrnCompositeEntry,
	type BrnCompositeEvent,
	type BrnCompositeItemInputs,
	type BrnCompositeMeasure,
	type BrnCompositeObservation,
	type BrnCompositeResult,
	type BrnCompositeState,
	type BrnCompositeStep,
} from './brn-composite-model';

type State<Item> = BrnCompositeState<Item>;
type Command<Item> = BrnCompositeCommand<Item>;
type Step<Item> = BrnCompositeStep<Item>;

const UNHANDLED: BrnCompositeResult = { preventDefault: false, stopPropagation: false };

function stay<Item>(state: State<Item>): Step<Item> {
	return { state, commands: [], result: UNHANDLED };
}

function settled<Item>(state: State<Item>): State<Item> {
	if (state.kind === 'defaulted') return state;
	const pointsAtItem = (brnCompositeSlots(state.entries)[state.index] ?? null) !== null;
	return pointsAtItem ? state : { ...state, kind: 'defaulted' };
}

function synced<Item>(state: State<Item>): State<Item> {
	if (state.kind === 'focused') return state;
	const index = brnCompositeSyncedIndex(state);
	return index === state.index ? state : settled({ ...state, index });
}

function replaced<Item>(state: State<Item>): State<Item> {
	const view = brnCompositeViewOf(state);
	const replacement = view.slots[state.index] ?? null;
	if (replacement !== null && !brnCompositeBlocked(view, state.index)) return settled({ ...state, kind: 'pointed' });
	const index = brnCompositeFallbackIndex(view, BRN_COMPOSITE_DEFAULT_INDEX);
	return settled({ ...state, kind: 'pointed', index });
}

function relisted<Item>(state: State<Item>, entries: readonly BrnCompositeEntry<Item>[]): State<Item> {
	const held = brnCompositeSlots(state.entries)[state.index] ?? null;
	const next: State<Item> = { ...state, entries };
	if (held === null) return state.kind === 'defaulted' ? synced(next) : settled(next);
	const index = brnCompositeSlotOf(brnCompositeSlots(entries), held.item);
	if (index === BRN_COMPOSITE_NO_INDEX) return replaced(next);
	switch (state.kind) {
		case 'defaulted': {
			return synced(next);
		}
		case 'pointed':
		case 'focused': {
			return { ...next, index };
		}
		case 'destroyed': {
			return state;
		}
	}
}

function reported<Item>(
	previous: State<Item>,
	state: State<Item>,
	commands: readonly Command<Item>[] = [],
	result: BrnCompositeResult = UNHANDLED,
): Step<Item> {
	const report: Command<Item>[] =
		state.index === previous.index ? [] : [{ type: 'report-highlight', index: state.index }];
	return { state, commands: [...report, ...commands], result };
}

function sameInputs(a: BrnCompositeItemInputs, b: BrnCompositeItemInputs): boolean {
	return (
		a.index === b.index &&
		a.disabled === b.disabled &&
		a.focusableWhenDisabled === b.focusableWhenDisabled &&
		a.active === b.active
	);
}

function sameMeasure(a: BrnCompositeMeasure, b: BrnCompositeMeasure): boolean {
	return (
		a.connected === b.connected &&
		a.visible === b.visible &&
		a.hidden === b.hidden &&
		a.nativeDisabled === b.nativeDisabled
	);
}

function added<Item>(state: State<Item>, item: Item, inputs: BrnCompositeItemInputs): State<Item> {
	if (state.entries.some((entry) => entry.item === item)) return state;
	const next = relisted(state, [...state.entries, { item, inputs, measure: BRN_COMPOSITE_UNMEASURED }]);
	return inputs.active ? synced(next) : next;
}

function removed<Item>(state: State<Item>, item: Item): State<Item> {
	if (!state.entries.some((entry) => entry.item === item)) return state;
	return relisted(
		state,
		state.entries.filter((entry) => entry.item !== item),
	);
}

function changed<Item>(state: State<Item>, item: Item, patch: Partial<BrnCompositeItemInputs>): State<Item> {
	const known = state.entries.find((entry) => entry.item === item) ?? null;
	if (known === null) return state;
	const inputs: BrnCompositeItemInputs = { ...known.inputs, ...patch };
	if (sameInputs(known.inputs, inputs)) return state;
	const entries = state.entries.map((entry) => (entry.item === item ? { ...entry, inputs } : entry));
	return synced(relisted(state, entries));
}

function observed<Item>(
	state: State<Item>,
	observations: readonly BrnCompositeObservation<Item>[],
	rootVisible: boolean,
): State<Item> {
	const seen = observations.flatMap((observation) => {
		const known = state.entries.find((entry) => entry.item === observation.item) ?? null;
		if (known === null) return [];
		return [sameMeasure(known.measure, observation.measure) ? known : { ...known, measure: observation.measure }];
	});
	const unseen = state.entries.filter((entry) => !seen.some((other) => other.item === entry.item));
	const entries = [...seen, ...unseen];
	const unchanged =
		rootVisible === state.rootVisible && entries.every((entry, index) => entry === state.entries[index]);
	if (unchanged) return state;
	return relisted({ ...state, rootVisible }, entries);
}

function indicesChanged<Item>(state: State<Item>, disabledIndices: readonly number[] | null): State<Item> {
	const next: State<Item> = { ...state, disabledIndices };
	if (state.kind === 'focused' || disabledIndices === null) return next;
	const view = brnCompositeViewOf(next);
	if (!brnCompositeBlocked(view, next.index)) return next;
	const index = brnCompositeMinIndex(view);
	return brnCompositeOutOfBounds(view.slots, index) ? next : { ...next, index };
}

function highlighted<Item>(state: State<Item>, index: number): State<Item> {
	return settled({ ...state, kind: 'pointed', index });
}

function keyPressed<Item>(state: State<Item>, event: BrnCompositeKeyPress, context: BrnCompositeContext): Step<Item> {
	const view = brnCompositeViewOf(state);
	const outcome = brnCompositeKeyOutcome(view, state.index, event, context);
	switch (outcome.kind) {
		case 'ignored': {
			return stay(state);
		}
		case 'moved': {
			const target = view.slots[outcome.index] ?? null;
			const commands: Command<Item>[] =
				target === null
					? []
					: [
							{ type: 'scroll-into-view', item: target.item },
							{ type: 'focus-item', item: target.item },
						];
			return reported(state, highlighted(state, outcome.index), commands, {
				preventDefault: outcome.preventDefault,
				stopPropagation: context.stopEventPropagation,
			});
		}
	}
}

function itemFocused<Item>(state: State<Item>, item: Item, context: BrnCompositeContext): State<Item> {
	const index = brnCompositeSlotOf(brnCompositeSlots(state.entries), item);
	if (context.disabled || index === BRN_COMPOSITE_NO_INDEX) return state;
	return state.kind === 'focused' && state.index === index ? state : { ...state, kind: 'focused', index };
}

function focusLeft<Item>(state: State<Item>): State<Item> {
	if (state.kind !== 'focused') return state;
	const next: State<Item> = { ...state, kind: 'pointed' };
	const view = brnCompositeViewOf(next);
	if (!brnCompositeBlocked(view, next.index)) return next;
	return { ...next, index: brnCompositeFallbackIndex(view, next.index) };
}

function itemPressed<Item>(state: State<Item>, item: Item, context: BrnCompositeContext): State<Item> {
	const slots = brnCompositeSlots(state.entries);
	const index = brnCompositeSlotOf(slots, item);
	if (context.disabled || index === BRN_COMPOSITE_NO_INDEX) return state;
	if (slots[index]?.inputs.disabled ?? false) return state;
	if (index === state.index && state.kind !== 'defaulted') return state;
	return { ...state, kind: 'pointed', index };
}

function itemHovered<Item>(state: State<Item>, item: Item, context: BrnCompositeContext): Step<Item> {
	const slots = brnCompositeSlots(state.entries);
	const index = brnCompositeSlotOf(slots, item);
	const entry = slots[index] ?? null;
	if (!context.highlightItemOnHover || context.disabled || entry === null || index === state.index) return stay(state);
	if (entry.inputs.disabled || entry.measure.nativeDisabled) return stay(state);
	return { state, commands: [{ type: 'focus-item', item }], result: UNHANDLED };
}

export function nextBrnCompositeState<Item, Field = never>(
	state: State<Item>,
	event: BrnCompositeEvent<Item, Field>,
	context: BrnCompositeContext,
): BrnCompositeStep<Item, Field> {
	if (state.kind === 'destroyed') return stay(state);
	switch (event.type) {
		case 'destroyed': {
			return stay({ ...state, kind: 'destroyed', entries: [] });
		}
		case 'item-added': {
			return reported(state, added(state, event.item, event.inputs));
		}
		case 'item-removed': {
			return reported(state, removed(state, event.item));
		}
		case 'item-input-changed': {
			return reported(state, changed(state, event.item, event.inputs));
		}
		case 'items-observed': {
			return reported(state, observed(state, event.observed, event.rootVisible));
		}
		case 'disabled-indices-input-changed': {
			return reported(state, indicesChanged(state, event.indices));
		}
		case 'highlight-input-changed': {
			return event.index === state.index ? stay(state) : stay(highlighted(state, event.index));
		}
		case 'highlight-requested': {
			return event.index === state.index ? stay(state) : reported(state, highlighted(state, event.index));
		}
		case 'tab-stop-sync-requested': {
			return reported(state, synced(state));
		}
		case 'key-pressed': {
			return keyPressed(state, event, context);
		}
		case 'item-focused': {
			return reported(state, itemFocused(state, event.item, context));
		}
		case 'field-focused': {
			return { state, commands: [{ type: 'select-field-text', field: event.field }], result: UNHANDLED };
		}
		case 'focus-left': {
			return reported(state, focusLeft(state));
		}
		case 'item-pressed': {
			return reported(state, itemPressed(state, event.item, context));
		}
		case 'item-hovered': {
			return itemHovered(state, event.item, context);
		}
	}
}
