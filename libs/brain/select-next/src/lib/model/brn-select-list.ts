import { brnSelectAlignsItemWithTrigger } from './brn-select-derived';
import { brnSelectHighlightCommands, brnSelectRelistedHighlight } from './brn-select-highlight';
import { type BrnSelectListPart, brnSelectListSourceOf } from './brn-select-list-part';
import {
	type BrnSelectCommand,
	type BrnSelectContext,
	type BrnSelectEntry,
	type BrnSelectEvent,
	type BrnSelectLive,
	type BrnSelectStep,
	BRN_SELECT_IGNORED,
	brnSelectIgnored,
	brnSelectStepped,
} from './brn-select-model';
import { BRN_SELECT_NO_ARROWS } from './brn-select-scroll';
import { brnSelectOrphanRepair } from './brn-select-selection';

type Live<Key, Value> = BrnSelectLive<Key, Value>;
type Entries<Key, Value> = readonly BrnSelectEntry<Key, Value>[];
type ListPartChange<Key, Value, Cause> = Extract<
	BrnSelectEvent<Key, Value, Cause>,
	{ readonly type: 'list-added' | 'list-renamed' | 'list-removed' }
>;
type Listing<Key, Value, Cause> = Extract<
	BrnSelectEvent<Key, Value, Cause>,
	{ readonly type: 'item-added' | 'item-changed' | 'item-removed' }
>;

function relisted<Key, Value, Cause>(
	state: Live<Key, Value>,
	entries: Entries<Key, Value>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, Cause> {
	const repair = brnSelectOrphanRepair<Key, Value, Cause>(state, entries, context);
	switch (state.kind) {
		case 'closed':
		case 'closing': {
			return brnSelectStepped({ ...state, entries }, repair);
		}
		case 'open': {
			const highlight = brnSelectRelistedHighlight(state, entries, context);
			const arrows = brnSelectAlignsItemWithTrigger(state, context) ? BRN_SELECT_NO_ARROWS : state.arrows;
			return brnSelectStepped({ ...state, entries, highlight, arrows }, [
				...repair,
				...brnSelectHighlightCommands<Key, Value, Cause>(state.highlight, highlight, 'none', context),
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

export function brnSelectListed<Key, Value, Cause>(
	state: Live<Key, Value>,
	event: Listing<Key, Value, Cause>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, Cause> {
	switch (event.type) {
		case 'item-added': {
			return relisted(state, brnSelectPlaced(state.entries, event.entry, event.follows), context);
		}
		case 'item-changed': {
			const known = state.entries.find((entry) => entry.key === event.entry.key);
			if (known === undefined) return brnSelectIgnored(state);
			return relisted(state, brnSelectPlaced(state.entries, event.entry, event.follows), context);
		}
		case 'item-removed': {
			const known = state.entries.some((entry) => entry.key === event.key);
			if (!known) return brnSelectIgnored(state);
			return relisted(
				{ ...state, indicators: state.indicators.filter((slot) => slot.key !== event.key) },
				state.entries.filter((entry) => entry.key !== event.key),
				context,
			);
		}
	}
}

function listPartSet<Key, Value, Cause>(
	state: Live<Key, Value>,
	list: BrnSelectListPart,
): BrnSelectStep<Key, Value, Cause> {
	switch (state.kind) {
		case 'closed': {
			return brnSelectStepped({ ...state, list });
		}
		case 'closing': {
			return brnSelectStepped({ ...state, list, arrows: BRN_SELECT_NO_ARROWS });
		}
		case 'open': {
			const stop: readonly BrnSelectCommand<Key, Value, Cause>[] =
				state.autoScroll === null ? [] : [{ type: 'cancel-timer', timer: 'scroll-tick' }];
			return brnSelectStepped({ ...state, list, arrows: BRN_SELECT_NO_ARROWS, autoScroll: null }, [
				...stop,
				{ type: 'measure-list', source: brnSelectListSourceOf(list) },
			]);
		}
	}
}

export function brnSelectListPartChanged<Key, Value, Cause>(
	state: Live<Key, Value>,
	event: ListPartChange<Key, Value, Cause>,
): BrnSelectStep<Key, Value, Cause> {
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
