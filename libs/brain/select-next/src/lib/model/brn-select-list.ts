import { brnSelectAlignsItemWithTrigger } from './brn-select-derived';
import { brnSelectHighlightCommands, brnSelectRelistedHighlight } from './brn-select-highlight';
import {
	type BrnSelectContext,
	type BrnSelectEntry,
	type BrnSelectEvent,
	type BrnSelectLive,
	type BrnSelectStep,
	brnSelectIgnored,
	brnSelectStepped,
} from './brn-select-model';
import { BRN_SELECT_NO_ARROWS } from './brn-select-scroll';
import { brnSelectIsSelected, brnSelectOrphanRepair } from './brn-select-selection';

type Live<Key, Value> = BrnSelectLive<Key, Value>;
type Entries<Key, Value> = readonly BrnSelectEntry<Key, Value>[];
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
			const step = relisted<Key, Value, Cause>(
				state,
				brnSelectPlaced(state.entries, event.entry, event.follows),
				context,
			);
			const flipped =
				brnSelectIsSelected(state.value, known.value, context) !==
				brnSelectIsSelected(state.value, event.entry.value, context);
			if (!flipped) return step;
			return { ...step, commands: [...step.commands, { type: 'notify-selection', keys: [event.entry.key] }] };
		}
		case 'item-removed': {
			const known = state.entries.some((entry) => entry.key === event.key);
			if (!known) return brnSelectIgnored(state);
			return relisted(
				state,
				state.entries.filter((entry) => entry.key !== event.key),
				context,
			);
		}
	}
}
