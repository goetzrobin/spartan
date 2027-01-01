import type { BrnFilterEntry, BrnFilterEvent, BrnFilterState } from '@spartan-ng/brain/core/pure';

function kept<Item>(entry: BrnFilterEntry<Item>, shown: readonly Item[]): BrnFilterEntry<Item> {
	const retained = shown.includes(entry.key);
	return entry.retained === retained ? entry : { ...entry, retained };
}

export function brnMenuKeptEntries<Item>(event: BrnFilterEvent<Item>, shown: readonly Item[]): BrnFilterEvent<Item> {
	if (event.type === 'item-registered' || event.type === 'item-changed') {
		return { ...event, entry: kept(event.entry, shown) };
	}
	if (event.type === 'items-input-changed') {
		return { ...event, entries: event.entries.map((entry) => kept(entry, shown)) };
	}
	return event;
}

export function brnMenuRetainedChanged<Item>(
	filter: BrnFilterState<Item>,
	item: Item,
	shown: readonly Item[],
): BrnFilterEvent<Item> | null {
	if (filter.kind === 'destroyed') return null;
	const entry = filter.entries.find((candidate) => candidate.key === item);
	if (entry === undefined) return null;
	const next = kept(entry, shown);
	return next === entry ? null : { type: 'item-changed', entry: next };
}
