import { brnSelectAlignsItemWithTrigger } from './brn-select-derived';
import {
	brnSelectClosingHighlight,
	brnSelectHighlightCommands,
	brnSelectRelistedHighlight,
} from './brn-select-highlight';
import { type BrnSelectListPart, brnSelectListSourceOf } from './brn-select-list-part';
import {
	type BrnSelectCommand,
	type BrnSelectContext,
	type BrnSelectEntry,
	type BrnSelectEvent,
	type BrnSelectLive,
	type BrnSelectOpen,
	type BrnSelectStep,
	BRN_SELECT_IGNORED,
	brnSelectIgnored,
	brnSelectStepped,
} from './brn-select-model';
import { brnSelectPartsWithout } from './brn-select-parts';
import { type BrnSelectListChange, brnSelectReconcileMarked } from './brn-select-reconcile';
import { BRN_SELECT_NO_ARROWS } from './brn-select-scroll';
import { brnSelectFirstSelected, brnSelectIsSelected } from './brn-select-selection';

type Live<Key, Value, List, Mark, Part> = BrnSelectLive<Key, Value, List, Mark, Part>;
type Entries<Key, Value> = readonly BrnSelectEntry<Key, Value>[];
type ListPartChange<Key, Value, List, Mark, Part, Cause> = Extract<
	BrnSelectEvent<Key, Value, List, Mark, Part, Cause>,
	{ readonly type: 'list-added' | 'list-renamed' | 'list-removed' }
>;
type Listing<Key, Value, List, Mark, Part, Cause> = Extract<
	BrnSelectEvent<Key, Value, List, Mark, Part, Cause>,
	{ readonly type: 'item-added' | 'item-changed' | 'item-removed' }
>;

function selectsNewEntry<Key, Value, List, Mark, Part>(
	state: BrnSelectOpen<Key, Value, List, Mark, Part>,
	fresh: BrnSelectEntry<Key, Value> | null,
	context: BrnSelectContext<Value>,
): boolean {
	if (fresh === null || !brnSelectIsSelected(state.value, fresh.value, context)) return false;
	const before = state.entries.find((entry) => entry.key === fresh.key);
	return before === undefined || !context.isItemEqualToValue(fresh.value, before.value);
}

function heldAfter<Key, Value, List, Mark, Part>(
	state: BrnSelectOpen<Key, Value, List, Mark, Part>,
	entries: Entries<Key, Value>,
	fresh: BrnSelectEntry<Key, Value> | null,
	context: BrnSelectContext<Value>,
): Key | null {
	if (selectsNewEntry(state, fresh, context)) return brnSelectFirstSelected(entries, state.value, context);
	const before = state.entries.find((entry) => entry.key === state.heldAnchor);
	const after = entries.find((entry) => entry.key === state.heldAnchor);
	if (before === undefined || after === undefined) return state.heldAnchor;
	if (context.isItemEqualToValue(after.value, before.value)) return state.heldAnchor;
	return brnSelectFirstSelected(entries, state.value, context);
}

function relisted<Key, Value, List, Mark, Part, Cause>(
	state: Live<Key, Value, List, Mark, Part>,
	entries: Entries<Key, Value>,
	fresh: BrnSelectEntry<Key, Value> | null,
	change: BrnSelectListChange,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	const { reconcile, commands: repair } = brnSelectReconcileMarked<Key, Value, List, Mark, Part, Cause>(state, change);
	switch (state.kind) {
		case 'closed': {
			return brnSelectStepped({ ...state, entries, reconcile }, repair);
		}
		case 'closing': {
			const { highlight, commands } = brnSelectClosingHighlight<Key, Value, List, Mark, Part, Cause>(state, entries);
			return brnSelectStepped({ ...state, entries, highlight, reconcile }, [...repair, ...commands]);
		}
		case 'open': {
			const heldAnchor = heldAfter(state, entries, fresh, context);
			const highlight = brnSelectRelistedHighlight({ ...state, heldAnchor }, entries, context);
			const moved =
				entries.length !== state.entries.length ||
				entries.some((entry, index) => entry.key !== state.entries[index]?.key);
			const resets = moved && brnSelectAlignsItemWithTrigger(state);
			const reset: readonly BrnSelectCommand<Key, Value, List, Mark, Part, Cause>[] = resets
				? [{ type: 'reset-aligned-height' }]
				: [];
			const arrows = resets ? BRN_SELECT_NO_ARROWS : state.arrows;
			return brnSelectStepped({ ...state, entries, highlight, arrows, heldAnchor, reconcile }, [
				...repair,
				...brnSelectHighlightCommands<Key, Value, List, Mark, Part, Cause>(state.highlight, highlight, 'none', context),
				...reset,
			]);
		}
	}
}

export function brnSelectPlaced<Key, Value>(
	entries: Entries<Key, Value>,
	entry: BrnSelectEntry<Key, Value>,
	follows: (other: Key) => boolean,
): Entries<Key, Value> {
	const others = entries.filter((other) => other.key !== entry.key);
	const next = others.findIndex((other) => !follows(other.key));
	return next === -1 ? [...others, entry] : [...others.slice(0, next), entry, ...others.slice(next)];
}

export function brnSelectListed<Key, Value, List, Mark, Part, Cause>(
	state: Live<Key, Value, List, Mark, Part>,
	event: Listing<Key, Value, List, Mark, Part, Cause>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	switch (event.type) {
		case 'item-added': {
			const entries = brnSelectPlaced(state.entries, event.entry, event.follows);
			return relisted(state, entries, event.entry, 'element', context);
		}
		case 'item-changed': {
			const known = state.entries.find((entry) => entry.key === event.entry.key);
			if (known === undefined) return brnSelectIgnored(state);
			const entries = brnSelectPlaced(state.entries, event.entry, event.follows);
			return relisted(state, entries, event.entry, 'value', context);
		}
		case 'item-removed': {
			const known = state.entries.some((entry) => entry.key === event.key);
			if (!known) return brnSelectIgnored(state);
			return relisted(
				{
					...state,
					indicators: state.indicators.filter((slot) => slot.key !== event.key),
					parts: brnSelectPartsWithout(state.parts, event.key),
				},
				state.entries.filter((entry) => entry.key !== event.key),
				null,
				'element',
				context,
			);
		}
	}
}

function listPartSet<Key, Value, List, Mark, Part, Cause>(
	state: Live<Key, Value, List, Mark, Part>,
	list: BrnSelectListPart<List>,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	switch (state.kind) {
		case 'closed': {
			return brnSelectStepped({ ...state, list });
		}
		case 'closing': {
			return brnSelectStepped({ ...state, list, arrows: BRN_SELECT_NO_ARROWS });
		}
		case 'open': {
			const stop: readonly BrnSelectCommand<Key, Value, List, Mark, Part, Cause>[] =
				state.autoScroll === null ? [] : [{ type: 'cancel-timer', timer: 'scroll-tick' }];
			return brnSelectStepped({ ...state, list, arrows: BRN_SELECT_NO_ARROWS, autoScroll: null }, [
				...stop,
				{ type: 'measure-list', source: brnSelectListSourceOf(list) },
			]);
		}
	}
}

export function brnSelectListPartChanged<Key, Value, List, Mark, Part, Cause>(
	state: Live<Key, Value, List, Mark, Part>,
	event: ListPartChange<Key, Value, List, Mark, Part, Cause>,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	const current = state.list;
	switch (event.type) {
		case 'list-added': {
			if (current.kind === 'none') return listPartSet(state, { kind: 'present', ref: event.ref, id: event.id });
			if (current.ref === event.ref) return brnSelectIgnored(state);
			return {
				state,
				commands: [{ type: 'report-second-list', held: current.ref, rejected: event.ref }],
				result: BRN_SELECT_IGNORED,
			};
		}
		case 'list-renamed': {
			if (current.kind === 'none' || current.ref !== event.ref || current.id === event.id) {
				return brnSelectIgnored(state);
			}
			return brnSelectStepped({ ...state, list: { ...current, id: event.id } });
		}
		case 'list-removed': {
			if (current.kind === 'none' || current.ref !== event.ref) return brnSelectIgnored(state);
			return listPartSet(state, { kind: 'none' });
		}
	}
}
