import type {
	BrnFilterCollator,
	BrnFilterEntry,
	BrnFilterGroup,
	BrnFilterGroupKey,
	BrnFilterMatching,
	BrnFilterResult,
	BrnFilterScore,
	BrnFilterTest,
} from './filter-types';

export function brnFilterContains(collator: BrnFilterCollator): BrnFilterTest {
	return (text, query) => {
		if (query === '') return true;
		for (let start = 0; start <= text.length - query.length; start += 1) {
			if (collator.compare(text.slice(start, start + query.length), query) === 0) return true;
		}
		return false;
	};
}

export function brnFilterStartsWith(collator: BrnFilterCollator): BrnFilterTest {
	return (text, query) => query === '' || collator.compare(text.slice(0, query.length), query) === 0;
}

export function brnFilterEndsWith(collator: BrnFilterCollator): BrnFilterTest {
	return (text, query) =>
		query === '' ||
		(text.length >= query.length && collator.compare(text.slice(text.length - query.length), query) === 0);
}

export interface BrnFilterTests {
	readonly contains: BrnFilterTest;
	readonly startsWith: BrnFilterTest;
	readonly endsWith: BrnFilterTest;
}

export const BRN_FILTER_COLLATION = { usage: 'search', sensitivity: 'base', ignorePunctuation: true } as const;

export function brnFilterTests(collator: BrnFilterCollator): BrnFilterTests {
	return {
		contains: brnFilterContains(collator),
		startsWith: brnFilterStartsWith(collator),
		endsWith: brnFilterEndsWith(collator),
	};
}

interface Scored<Key> {
	readonly entry: BrnFilterEntry<Key>;
	readonly score: number;
	readonly position: number;
}

function byScore<Key>(a: Scored<Key>, b: Scored<Key>): number {
	return b.score - a.score || a.position - b.position;
}

function ranked<Key>(entries: readonly BrnFilterEntry<Key>[], query: string, score: BrnFilterScore): readonly Key[] {
	const scored: readonly Scored<Key>[] = entries
		.map((entry, position) => ({
			entry,
			position,
			score: entry.text === null || entry.text === '' ? 0 : score(entry.text, query, entry.keywords),
		}))
		.filter((item) => item.score > 0);
	const loose = scored.filter((item) => item.entry.group === null).sort(byScore);
	const groupKeys = [...new Set(scored.flatMap((item) => (item.entry.group === null ? [] : [item.entry.group])))];
	const groups = groupKeys
		.map((group, position) => {
			const members = scored.filter((item) => item.entry.group === group).sort(byScore);
			return { members, position, best: Math.max(...members.map((item) => item.score)) };
		})
		.sort((a, b) => b.best - a.best || a.position - b.position);
	return [...loose, ...groups.flatMap((group) => group.members)].map((item) => item.entry.key);
}

export function brnFilterMatches<Key>(
	entries: readonly BrnFilterEntry<Key>[],
	query: string,
	matching: BrnFilterMatching,
): BrnFilterResult<Key> {
	if (query === '') return { kind: 'unfiltered' };
	switch (matching.kind) {
		case 'off': {
			return { kind: 'unfiltered' };
		}
		case 'test': {
			const keys = entries
				.filter((entry) => entry.text !== null && matching.test(entry.text, query, entry.keywords))
				.map((entry) => entry.key);
			return { kind: 'matched', keys, sorted: false };
		}
		case 'score': {
			return { kind: 'matched', keys: ranked(entries, query, matching.score), sorted: true };
		}
	}
}

export function brnFilterMatched<Key>(result: BrnFilterResult<Key>, key: Key): boolean {
	switch (result.kind) {
		case 'unfiltered': {
			return true;
		}
		case 'matched': {
			return result.keys.includes(key);
		}
	}
}

export function brnFilterResultEmpty<Key>(
	entries: readonly BrnFilterEntry<Key>[],
	result: BrnFilterResult<Key>,
): boolean {
	switch (result.kind) {
		case 'unfiltered': {
			return entries.length === 0;
		}
		case 'matched': {
			return result.keys.length === 0;
		}
	}
}

export function brnFilterRendered<Key>(
	entries: readonly BrnFilterEntry<Key>[],
	result: BrnFilterResult<Key>,
	limit: number | null,
): readonly BrnFilterEntry<Key>[] {
	const capped = (list: readonly BrnFilterEntry<Key>[]) => (limit === null ? list : list.slice(0, Math.max(0, limit)));
	switch (result.kind) {
		case 'unfiltered': {
			return capped(entries);
		}
		case 'matched': {
			const matched = capped(
				result.sorted
					? result.keys.flatMap((key) => entries.filter((entry) => entry.key === key))
					: entries.filter((entry) => result.keys.includes(entry.key)),
			);
			const kept = entries.filter((entry) => entry.retained && !matched.includes(entry));
			if (kept.length === 0) return matched;
			return result.sorted
				? [...matched, ...kept]
				: entries.filter((entry) => matched.includes(entry) || kept.includes(entry));
		}
	}
}

function groupIsHidden<Key>(
	entries: readonly BrnFilterEntry<Key>[],
	groups: readonly BrnFilterGroup[],
	keys: readonly Key[],
	group: BrnFilterGroupKey,
	seen: readonly BrnFilterGroupKey[],
): boolean {
	const items = entries.filter((entry) => entry.group === group);
	if (groups.some((candidate) => candidate.key === group && candidate.retained)) return false;
	const nested = groups.filter((candidate) => candidate.parent === group && !seen.includes(candidate.key));
	if (items.length + nested.length === 0) return false;
	if (items.some((entry) => entry.retained || keys.includes(entry.key))) return false;
	return nested.every((child) => groupIsHidden(entries, groups, keys, child.key, [...seen, child.key]));
}

export function brnFilterGroupIsHidden<Key>(
	entries: readonly BrnFilterEntry<Key>[],
	groups: readonly BrnFilterGroup[],
	result: BrnFilterResult<Key>,
	group: BrnFilterGroupKey,
): boolean {
	switch (result.kind) {
		case 'unfiltered': {
			return false;
		}
		case 'matched': {
			return groupIsHidden(entries, groups, result.keys, group, [group]);
		}
	}
}
