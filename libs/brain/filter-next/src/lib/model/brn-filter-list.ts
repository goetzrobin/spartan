import { brnFilterEntriesOrdered, brnFilterEntriesReplaced, brnFilterGroupsWith } from '@spartan-ng/brain/core/pure';
import type { BrnFilterEvent, BrnFilterLive } from './brn-filter-model';

export type BrnFilterListEvent<Key> = Extract<
	BrnFilterEvent<Key>,
	{
		readonly type:
			| 'item-registered'
			| 'item-changed'
			| 'item-removed'
			| 'items-ordered'
			| 'items-input-changed'
			| 'group-registered'
			| 'group-removed'
			| 'matching-input-changed'
			| 'value-changed';
	}
>;

export function brnFilterListAfter<Key>(state: BrnFilterLive<Key>, event: BrnFilterListEvent<Key>): BrnFilterLive<Key> {
	switch (event.type) {
		case 'item-registered': {
			const known = state.entries.some((entry) => entry.key === event.entry.key);
			return {
				...state,
				entries: known ? brnFilterEntriesReplaced(state.entries, event.entry) : [...state.entries, event.entry],
			};
		}
		case 'item-changed': {
			return { ...state, entries: brnFilterEntriesReplaced(state.entries, event.entry) };
		}
		case 'item-removed': {
			return { ...state, entries: state.entries.filter((entry) => entry.key !== event.key) };
		}
		case 'items-ordered': {
			return { ...state, entries: brnFilterEntriesOrdered(state.entries, event.keys) };
		}
		case 'items-input-changed': {
			return { ...state, entries: event.entries, groups: event.groups };
		}
		case 'group-registered': {
			return { ...state, groups: brnFilterGroupsWith(state.groups, event.group) };
		}
		case 'group-removed': {
			return { ...state, groups: state.groups.filter((group) => group.key !== event.key) };
		}
		case 'matching-input-changed': {
			return { ...state, matching: event.matching };
		}
		case 'value-changed': {
			return { ...state, value: event.value };
		}
	}
}
