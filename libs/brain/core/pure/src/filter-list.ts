import type { BrnFilterEntry, BrnFilterGroup } from './filter-types';

/** The entries with the one of the same key replaced by `entry`. */
export function brnFilterEntriesReplaced<Key>(
	entries: readonly BrnFilterEntry<Key>[],
	entry: BrnFilterEntry<Key>,
): readonly BrnFilterEntry<Key>[] {
	return entries.map((existing) => (existing.key === entry.key ? entry : existing));
}

/** The entries in the order of `keys`, then the entries no key lists, in their order. */
export function brnFilterEntriesOrdered<Key>(
	entries: readonly BrnFilterEntry<Key>[],
	keys: readonly Key[],
): readonly BrnFilterEntry<Key>[] {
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

/** The groups with `group` added, replacing one of the same key. */
export function brnFilterGroupsWith(
	groups: readonly BrnFilterGroup[],
	group: BrnFilterGroup,
): readonly BrnFilterGroup[] {
	return [...groups.filter((existing) => existing.key !== group.key), group];
}
