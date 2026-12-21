import type { BrnFilterEntry, BrnFilterEvent, BrnFilterGroup, BrnFilterLive } from './brn-filter-model';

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

function replaced<Key>(
	entries: readonly BrnFilterEntry<Key>[],
	entry: BrnFilterEntry<Key>,
): readonly BrnFilterEntry<Key>[] {
	return entries.map((existing) => (existing.key === entry.key ? entry : existing));
}

function ordered<Key>(entries: readonly BrnFilterEntry<Key>[], keys: readonly Key[]): readonly BrnFilterEntry<Key>[] {
	const listedKeys = new Set(keys);
	const byKey = new Map<Key, BrnFilterEntry<Key>[]>();
	for (const entry of entries) {
		const same = byKey.get(entry.key);
		if (same === undefined) byKey.set(entry.key, [entry]);
		else same.push(entry);
	}
	const listed = [...listedKeys].flatMap((key) => byKey.get(key) ?? []);
	return [...listed, ...entries.filter((entry) => !listedKeys.has(entry.key))];
}

function withGroup(groups: readonly BrnFilterGroup[], group: BrnFilterGroup): readonly BrnFilterGroup[] {
	return [...groups.filter((existing) => existing.key !== group.key), group];
}

export function brnFilterListAfter<Key>(state: BrnFilterLive<Key>, event: BrnFilterListEvent<Key>): BrnFilterLive<Key> {
	switch (event.type) {
		case 'item-registered': {
			const known = state.entries.some((entry) => entry.key === event.entry.key);
			return { ...state, entries: known ? replaced(state.entries, event.entry) : [...state.entries, event.entry] };
		}
		case 'item-changed': {
			return { ...state, entries: replaced(state.entries, event.entry) };
		}
		case 'item-removed': {
			return { ...state, entries: state.entries.filter((entry) => entry.key !== event.key) };
		}
		case 'items-ordered': {
			return { ...state, entries: ordered(state.entries, event.keys) };
		}
		case 'items-input-changed': {
			return { ...state, entries: event.entries, groups: event.groups };
		}
		case 'group-registered': {
			return { ...state, groups: withGroup(state.groups, event.group) };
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
