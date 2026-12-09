import type { BrnTabsEvent } from './brn-tabs-events';
import { brnTabsActiveMarks, type BrnTabsDraft, brnTabsEntryOfTab, brnTabsRovingActive } from './brn-tabs-lookup';
import {
	BRN_TABS_CLOSED_SLOT,
	type BrnTabsCommand,
	type BrnTabsMountPolicy,
	type BrnTabsPanelEntry,
	type BrnTabsParts,
	type BrnTabsPlacement,
	type BrnTabsPresenceEntry,
	type BrnTabsPress,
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
	return unsettled(shared, { tabs: [...shared.tabs, entry], hadTabs: true }, brnTabsActiveMarks(shared, entry, false));
}

export function brnTabsTabChanged<P extends BrnTabsParts>(
	shared: BrnTabsShared<P>,
	next: BrnTabsTabEntry<P>,
): BrnTabsDraft<P> {
	const before = brnTabsEntryOfTab(shared.tabs, next.tab);
	if (before === null) return { shared, commands: [] };
	const marks = brnTabsActiveMarks(shared, next, brnTabsRovingActive(shared.value, before));
	return unsettled(shared, { tabs: shared.tabs.map((entry) => (entry === before ? next : entry)) }, marks);
}

function unpressed<P extends BrnTabsParts>(press: BrnTabsPress<P>, tab: P['tab']): BrnTabsPress<P> {
	switch (press.kind) {
		case 'none': {
			return press;
		}
		case 'primary-down':
		case 'secondary-down':
		case 'activated': {
			return press.tab === tab ? { kind: 'none' } : press;
		}
	}
}

export function brnTabsTabRemoved<P extends BrnTabsParts>(shared: BrnTabsShared<P>, tab: P['tab']): BrnTabsDraft<P> {
	if (brnTabsEntryOfTab(shared.tabs, tab) === null) return { shared, commands: [] };
	return unsettled(
		shared,
		{ tabs: shared.tabs.filter((entry) => entry.tab !== tab), press: unpressed(shared.press, tab) },
		[],
	);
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

type Added<P extends BrnTabsParts, Type extends BrnTabsEvent<P>['type']> = Extract<BrnTabsEvent<P>, { type: Type }>;

export function brnTabsPanelAdded<P extends BrnTabsParts>(
	shared: BrnTabsShared<P>,
	event: Added<P, 'panel-added'>,
): BrnTabsDraft<P> {
	if (shared.panels.some((entry) => entry.panel === event.panel)) return { shared, commands: [] };
	const entry: BrnTabsPanelEntry<P> = {
		panel: event.panel,
		value: event.value,
		id: event.id,
		presence: event.presence,
		inherited: event.inherited,
		slot: event.presence === null ? brnTabsRestingSlot(event.value === shared.value) : BRN_TABS_CLOSED_SLOT,
	};
	return unsettled(shared, { panels: [...shared.panels, entry] }, []);
}

function replaced<P extends BrnTabsParts>(
	shared: BrnTabsShared<P>,
	before: BrnTabsPresenceEntry<P>,
	value: P['value'],
	policy: BrnTabsMountPolicy,
): BrnTabsDraft<P> {
	const kept = before.value === value && before.slot.mounted;
	const placed = brnTabsPresencePlaced({ ...before, value, policy }, before.rendered, shared);
	const next: BrnTabsPresenceEntry<P> = kept ? { ...placed.entry, rendered: true, slot: before.slot } : placed.entry;
	const commands = kept ? placed.commands.filter((command) => command.type === 'mount-presence') : placed.commands;
	const presences = shared.presences.map((entry) => (entry === before ? next : entry));
	const inheriting = shared.panels.filter(
		(entry) => entry.presence === before.presence && entry.inherited && entry.value !== value,
	);
	const panels = shared.panels.map((entry) => (inheriting.includes(entry) ? { ...entry, value } : entry));
	return inheriting.reduce<BrnTabsDraft<P>>((draft, entry) => followed(draft, entry.panel, value), {
		shared: { ...shared, presences, panels },
		commands,
	});
}

function followed<P extends BrnTabsParts>(
	draft: BrnTabsDraft<P>,
	panel: P['panel'],
	value: P['value'],
): BrnTabsDraft<P> {
	return draft.shared.presences
		.filter((entry) => entry.panel === panel && entry.value !== value)
		.reduce<BrnTabsDraft<P>>((result, entry) => {
			const next = replaced(result.shared, entry, value, entry.policy);
			return { shared: next.shared, commands: [...result.commands, ...next.commands] };
		}, draft);
}

export function brnTabsPanelChanged<P extends BrnTabsParts>(
	shared: BrnTabsShared<P>,
	event: Added<P, 'panel-input-changed'>,
): BrnTabsDraft<P> {
	const before = shared.panels.find((entry) => entry.panel === event.panel);
	if (before === undefined) return { shared, commands: [] };
	const moved = before.presence === null && before.value !== event.value;
	const next: BrnTabsPanelEntry<P> = {
		...before,
		value: event.value,
		id: event.id,
		inherited: event.inherited,
		slot: moved ? brnTabsRestingSlot(event.value === shared.value) : before.slot,
	};
	const panels = shared.panels.map((entry) => (entry === before ? next : entry));
	return followed({ shared: { ...shared, panels }, commands: [] }, event.panel, event.value);
}

export function brnTabsPanelRemoved<P extends BrnTabsParts>(
	shared: BrnTabsShared<P>,
	panel: P['panel'],
): BrnTabsShared<P> {
	return { ...shared, panels: shared.panels.filter((entry) => entry.panel !== panel) };
}

export function brnTabsPresenceAdded<P extends BrnTabsParts>(
	shared: BrnTabsShared<P>,
	event: Added<P, 'presence-added'>,
): BrnTabsDraft<P> {
	if (shared.presences.some((entry) => entry.presence === event.presence)) return { shared, commands: [] };
	const placed = brnTabsPresencePlaced(event, false, shared);
	return { shared: { ...shared, presences: [...shared.presences, placed.entry] }, commands: placed.commands };
}

export function brnTabsPresenceChanged<P extends BrnTabsParts>(
	shared: BrnTabsShared<P>,
	presence: P['presence'],
	value: P['value'],
	policy: BrnTabsMountPolicy,
): BrnTabsDraft<P> {
	const before = shared.presences.find((entry) => entry.presence === presence);
	return before === undefined ? { shared, commands: [] } : replaced(shared, before, value, policy);
}

export function brnTabsPresenceRemoved<P extends BrnTabsParts>(
	shared: BrnTabsShared<P>,
	presence: P['presence'],
): BrnTabsShared<P> {
	return { ...shared, presences: shared.presences.filter((entry) => entry.presence !== presence) };
}
