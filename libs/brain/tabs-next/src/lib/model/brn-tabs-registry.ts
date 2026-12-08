import { type BrnTabsDraft, brnTabsEntryOfTab } from './brn-tabs-lookup';
import {
	BRN_TABS_CLOSED_SLOT,
	type BrnTabsCommand,
	type BrnTabsMountPolicy,
	type BrnTabsPanelEntry,
	type BrnTabsParts,
	type BrnTabsPlacement,
	type BrnTabsPresenceEntry,
	type BrnTabsShared,
	type BrnTabsTabEntry,
} from './brn-tabs-model';
import { brnTabsDirectionSettled, brnTabsMeasured, brnTabsResolved } from './brn-tabs-selection';
import { brnTabsPresencePlaced, brnTabsRestingSlot } from './brn-tabs-slots';

function unsettled<P extends BrnTabsParts>(
	shared: BrnTabsShared<P>,
	patch: Partial<BrnTabsShared<P>>,
	commands: readonly BrnTabsCommand<P>[],
): BrnTabsDraft<P> {
	return {
		shared: { ...shared, ...patch, settled: false },
		commands: shared.settled ? [...commands, { type: 'settle-after-render' }] : commands,
	};
}

export function brnTabsTabAdded<P extends BrnTabsParts>(
	shared: BrnTabsShared<P>,
	entry: BrnTabsTabEntry<P>,
): BrnTabsDraft<P> {
	if (brnTabsEntryOfTab(shared.tabs, entry.tab) !== null) return { shared, commands: [] };
	const marks: readonly BrnTabsCommand<P>[] =
		entry.value === shared.value ? [{ type: 'mark-active', tab: entry.tab, active: true }] : [];
	return unsettled(shared, { tabs: [...shared.tabs, entry], hadTabs: true }, marks);
}

export function brnTabsTabChanged<P extends BrnTabsParts>(
	shared: BrnTabsShared<P>,
	next: BrnTabsTabEntry<P>,
): BrnTabsDraft<P> {
	const before = brnTabsEntryOfTab(shared.tabs, next.tab);
	if (before === null) return { shared, commands: [] };
	const was = before.value === shared.value;
	const is = next.value === shared.value;
	const marks: readonly BrnTabsCommand<P>[] = was === is ? [] : [{ type: 'mark-active', tab: next.tab, active: is }];
	return unsettled(shared, { tabs: shared.tabs.map((entry) => (entry === before ? next : entry)) }, marks);
}

export function brnTabsTabRemoved<P extends BrnTabsParts>(shared: BrnTabsShared<P>, tab: P['tab']): BrnTabsDraft<P> {
	if (brnTabsEntryOfTab(shared.tabs, tab) === null) return { shared, commands: [] };
	const press = shared.press.kind === 'pointer' && shared.press.tab === tab ? { kind: 'none' as const } : shared.press;
	return unsettled(shared, { tabs: shared.tabs.filter((entry) => entry.tab !== tab), press }, []);
}

function ordered<Entry, Key>(entries: readonly Entry[], keys: readonly Key[], keyOf: (entry: Entry) => Key): Entry[] {
	const rank = (entry: Entry): number => {
		const index = keys.indexOf(keyOf(entry));
		return index === -1 ? keys.length : index;
	};
	return [...entries].sort((a, b) => rank(a) - rank(b));
}

export function brnTabsPartsSettled<P extends BrnTabsParts>(
	shared: BrnTabsShared<P>,
	placements: readonly BrnTabsPlacement<P>[],
	panels: readonly P['panel'][],
): BrnTabsDraft<P> {
	const arranged: BrnTabsShared<P> = {
		...shared,
		settled: true,
		tabs: ordered(
			shared.tabs,
			placements.map((placement) => placement.tab),
			(entry) => entry.tab,
		),
		panels: ordered(shared.panels, panels, (entry) => entry.panel),
	};
	const resolved = brnTabsResolved({ shared: brnTabsDirectionSettled(arranged, placements), commands: [] });
	const measured = brnTabsMeasured(resolved.shared);
	return { shared: measured.shared, commands: [...resolved.commands, ...measured.commands] };
}

export function brnTabsPanelAdded<P extends BrnTabsParts>(
	shared: BrnTabsShared<P>,
	panel: P['panel'],
	value: P['value'],
	id: string,
	presence: P['presence'] | null,
): BrnTabsDraft<P> {
	if (shared.panels.some((entry) => entry.panel === panel)) return { shared, commands: [] };
	const entry: BrnTabsPanelEntry<P> = {
		panel,
		value,
		id,
		presence,
		slot: presence === null ? brnTabsRestingSlot(value === shared.value) : BRN_TABS_CLOSED_SLOT,
	};
	return unsettled(shared, { panels: [...shared.panels, entry] }, []);
}

export function brnTabsPanelChanged<P extends BrnTabsParts>(
	shared: BrnTabsShared<P>,
	panel: P['panel'],
	value: P['value'],
	id: string,
): BrnTabsShared<P> {
	return {
		...shared,
		panels: shared.panels.map((entry) => {
			if (entry.panel !== panel) return entry;
			const slot =
				entry.presence !== null || entry.value === value ? entry.slot : brnTabsRestingSlot(value === shared.value);
			return { ...entry, value, id, slot };
		}),
	};
}

export function brnTabsPanelRemoved<P extends BrnTabsParts>(
	shared: BrnTabsShared<P>,
	panel: P['panel'],
): BrnTabsShared<P> {
	return { ...shared, panels: shared.panels.filter((entry) => entry.panel !== panel) };
}

export function brnTabsPresenceAdded<P extends BrnTabsParts>(
	shared: BrnTabsShared<P>,
	presence: P['presence'],
	value: P['value'],
	policy: BrnTabsMountPolicy,
): BrnTabsDraft<P> {
	if (shared.presences.some((entry) => entry.presence === presence)) return { shared, commands: [] };
	const placed = brnTabsPresencePlaced(presence, value, policy, false, shared);
	return { shared: { ...shared, presences: [...shared.presences, placed.entry] }, commands: placed.commands };
}

export function brnTabsPresenceChanged<P extends BrnTabsParts>(
	shared: BrnTabsShared<P>,
	presence: P['presence'],
	value: P['value'],
	policy: BrnTabsMountPolicy,
): BrnTabsDraft<P> {
	const before = shared.presences.find((entry) => entry.presence === presence);
	if (before === undefined) return { shared, commands: [] };
	const kept = before.value === value && before.slot.mounted;
	const placed = brnTabsPresencePlaced(presence, value, policy, before.rendered, shared);
	const next: BrnTabsPresenceEntry<P> = kept ? { ...placed.entry, rendered: true, slot: before.slot } : placed.entry;
	return {
		shared: { ...shared, presences: shared.presences.map((entry) => (entry === before ? next : entry)) },
		commands: kept ? placed.commands.filter((command) => command.type === 'mount-presence') : placed.commands,
	};
}

export function brnTabsPresenceRemoved<P extends BrnTabsParts>(
	shared: BrnTabsShared<P>,
	presence: P['presence'],
): BrnTabsShared<P> {
	return { ...shared, presences: shared.presences.filter((entry) => entry.presence !== presence) };
}
