import {
	BRN_COMPOSITE_NO_INDEX,
	brnCompositeActiveIndex,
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
	type BrnCompositeEntry,
	type BrnCompositeItemInputs,
	type BrnCompositeMeasure,
	type BrnCompositeObservation,
	type BrnCompositeState,
} from './brn-composite-model';

type State<Item> = BrnCompositeState<Item>;
type Command<Item> = BrnCompositeCommand<Item>;

export function brnCompositeSettled<Item>(state: State<Item>): State<Item> {
	if (state.kind === 'defaulted') return state;
	const pointsAtItem = (brnCompositeSlots(state.entries)[state.index] ?? null) !== null;
	return pointsAtItem ? state : { ...state, kind: 'defaulted' };
}

export function brnCompositeSynced<Item>(state: State<Item>): State<Item> {
	if (state.kind === 'focused') return state;
	const index = brnCompositeSyncedIndex(state);
	return index === state.index ? state : brnCompositeSettled({ ...state, index });
}

function replaced<Item>(state: State<Item>): State<Item> {
	const view = brnCompositeViewOf(state);
	const replacement = view.slots[state.index] ?? null;
	if (replacement !== null && !brnCompositeBlocked(view, state.index))
		return brnCompositeSettled({ ...state, kind: 'pointed' });
	const index = brnCompositeFallbackIndex(view, BRN_COMPOSITE_DEFAULT_INDEX);
	return brnCompositeSettled({ ...state, kind: 'pointed', index });
}

function defaultedAfter<Item>(state: State<Item>, next: State<Item>, heldIndex: number): State<Item> {
	const synced = brnCompositeSynced(next);
	const shrank = next.entries.length < state.entries.length;
	const vacant = (brnCompositeSlots(synced.entries)[synced.index] ?? null) === null;
	if (!shrank || !vacant) return synced;
	const fallback = brnCompositeFallbackIndex(brnCompositeViewOf(synced), BRN_COMPOSITE_DEFAULT_INDEX);
	return { ...synced, index: heldIndex === BRN_COMPOSITE_NO_INDEX ? fallback : heldIndex };
}

function relisted<Item>(state: State<Item>, entries: readonly BrnCompositeEntry<Item>[]): State<Item> {
	const held = brnCompositeSlots(state.entries)[state.index] ?? null;
	const next: State<Item> = { ...state, entries };
	if (held === null) {
		return state.kind === 'defaulted' ? defaultedAfter(state, next, BRN_COMPOSITE_NO_INDEX) : brnCompositeSettled(next);
	}
	const index = brnCompositeSlotOf(brnCompositeSlots(entries), held.item);
	if (index === BRN_COMPOSITE_NO_INDEX) return replaced(next);
	switch (state.kind) {
		case 'defaulted': {
			return defaultedAfter(state, next, index);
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

export function brnCompositeAdded<Item>(state: State<Item>, item: Item, inputs: BrnCompositeItemInputs): State<Item> {
	if (state.entries.some((entry) => entry.item === item)) return state;
	const next = relisted(state, [...state.entries, { item, inputs, measure: BRN_COMPOSITE_UNMEASURED }]);
	return inputs.active ? brnCompositeSynced(next) : next;
}

export function brnCompositeRemoved<Item>(state: State<Item>, item: Item): State<Item> {
	if (!state.entries.some((entry) => entry.item === item)) return state;
	return relisted(
		state,
		state.entries.filter((entry) => entry.item !== item),
	);
}

export function brnCompositeChanged<Item>(
	state: State<Item>,
	item: Item,
	patch: Partial<BrnCompositeItemInputs>,
): State<Item> {
	const known = state.entries.find((entry) => entry.item === item) ?? null;
	if (known === null) return state;
	const inputs: BrnCompositeItemInputs = { ...known.inputs, ...patch };
	if (sameInputs(known.inputs, inputs)) return state;
	const entries = state.entries.map((entry) => (entry.item === item ? { ...entry, inputs } : entry));
	const moved = relisted(state, entries);
	const eligibility = 'active' in patch || 'disabled' in patch || 'focusableWhenDisabled' in patch;
	return eligibility ? brnCompositeSynced(moved) : moved;
}

export function brnCompositeObserved<Item>(
	state: State<Item>,
	observations: readonly BrnCompositeObservation<Item>[],
	rootVisible: boolean,
): State<Item> {
	const known = new Map(state.entries.map((entry) => [entry.item, entry]));
	const seen = observations.flatMap((observation) => {
		const entry = known.get(observation.item);
		if (entry === undefined) return [];
		return [sameMeasure(entry.measure, observation.measure) ? entry : { ...entry, measure: observation.measure }];
	});
	const listed = new Set(seen.map((entry) => entry.item));
	const entries = [...seen, ...state.entries.filter((entry) => !listed.has(entry.item))];
	const firstLook = !state.observed && entries.length > 0;
	const unchanged =
		rootVisible === state.rootVisible && entries.every((entry, index) => entry === state.entries[index]);
	if (unchanged && !firstLook) return state;
	return relisted({ ...state, rootVisible, observed: state.observed || firstLook }, entries);
}

export function brnCompositeFirstLook<Item>(previous: State<Item>, state: State<Item>): readonly Command<Item>[] {
	if (previous.observed || !state.observed) return [];
	const slots = brnCompositeSlots(state.entries);
	const active = slots[brnCompositeActiveIndex(slots)] ?? null;
	return active === null ? [] : [{ type: 'scroll-into-view', item: active.item }];
}

export function brnCompositeIndicesChanged<Item>(
	state: State<Item>,
	disabledIndices: readonly number[] | null,
): State<Item> {
	const next: State<Item> = { ...state, disabledIndices };
	if (state.kind === 'focused' || disabledIndices === null) return next;
	const view = brnCompositeViewOf(next);
	if (!brnCompositeBlocked(view, next.index)) return next;
	const index = brnCompositeMinIndex(view);
	return brnCompositeOutOfBounds(view.slots, index) ? next : { ...next, index };
}
