import { brnTabsActiveMarks, type BrnTabsDraft, brnTabsEntryOfTab, brnTabsRovingActive } from './brn-tabs-lookup';
import type {
	BrnTabsCommand,
	BrnTabsParts,
	BrnTabsPlacement,
	BrnTabsPress,
	BrnTabsShared,
	BrnTabsTabEntry,
} from './brn-tabs-model';
import { brnTabsDirectionSettled, brnTabsMeasured, brnTabsResolved } from './brn-tabs-selection';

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

export function brnTabsPartsMoved<P extends BrnTabsParts>(shared: BrnTabsShared<P>): BrnTabsDraft<P> {
	return unsettled(shared, {}, []);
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
		case 'primary-released':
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
