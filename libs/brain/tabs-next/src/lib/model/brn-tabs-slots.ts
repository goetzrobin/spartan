import type { BrnTabsDraft } from './brn-tabs-lookup';
import {
	BRN_TABS_CLOSED_SLOT,
	BRN_TABS_OPEN_SLOT,
	type BrnTabsCommand,
	type BrnTabsPanelEntry,
	type BrnTabsParts,
	type BrnTabsPresenceEntry,
	type BrnTabsShared,
	type BrnTabsSlot,
	type BrnTabsSlotOwner,
	type BrnTabsSlotPolicy,
	type BrnTabsSlotPresenceEntry,
	type BrnTabsWait,
} from './brn-tabs-model';

interface Moved<P extends BrnTabsParts> {
	readonly slot: BrnTabsSlot;
	readonly commands: readonly BrnTabsCommand<P>[];
}

interface Placed<P extends BrnTabsParts, Entry extends BrnTabsPresenceEntry<P>> {
	readonly entry: Entry;
	readonly commands: readonly BrnTabsCommand<P>[];
}

export function brnTabsRestingSlot(open: boolean): BrnTabsSlot {
	return open ? BRN_TABS_OPEN_SLOT : BRN_TABS_CLOSED_SLOT;
}

function panelOf<P extends BrnTabsParts>(
	panels: readonly BrnTabsPanelEntry<P>[],
	owner: BrnTabsSlotOwner<P>,
): P['panel'] | null {
	switch (owner.kind) {
		case 'panel': {
			return owner.panel;
		}
		case 'presence': {
			return (
				panels.find((entry) => entry.link.kind === 'presence' && entry.link.presence === owner.presence)?.panel ?? null
			);
		}
	}
}

function opened<P extends BrnTabsParts>(slot: BrnTabsSlot, owner: BrnTabsSlotOwner<P>, change: number): Moved<P> {
	switch (slot.kind) {
		case 'closed': {
			return {
				slot: { kind: 'starting', since: change, painted: false },
				commands: [{ type: 'await-frame', wait: { kind: 'starting-paint', change, owner } }],
			};
		}
		case 'ending': {
			return { slot: BRN_TABS_OPEN_SLOT, commands: [] };
		}
		case 'starting':
		case 'open': {
			return { slot, commands: [] };
		}
	}
}

function closed<P extends BrnTabsParts>(
	slot: BrnTabsSlot,
	owner: BrnTabsSlotOwner<P>,
	change: number,
	panels: readonly BrnTabsPanelEntry<P>[],
): Moved<P> {
	switch (slot.kind) {
		case 'closed':
		case 'ending': {
			return { slot, commands: [] };
		}
		case 'starting':
		case 'open': {
			const wait: BrnTabsWait<P> = { kind: 'ending-animations', change, owner };
			return {
				slot: { kind: 'ending', since: change },
				commands: [{ type: 'await-animations', wait, panel: panelOf(panels, owner) }],
			};
		}
	}
}

function moved<P extends BrnTabsParts>(
	slot: BrnTabsSlot,
	open: boolean,
	owner: BrnTabsSlotOwner<P>,
	shared: BrnTabsShared<P>,
): Moved<P> {
	return open ? opened(slot, owner, shared.change) : closed(slot, owner, shared.change, shared.panels);
}

export function brnTabsLazyShown<P extends BrnTabsParts>(
	entry: Extract<BrnTabsPresenceEntry<P>, { policy: 'once-selected' }>,
	shared: BrnTabsShared<P>,
): Placed<P, BrnTabsPresenceEntry<P>> {
	const panel = shared.panels.find((candidate) => candidate.panel === entry.panel);
	if (entry.rendered || panel === undefined || panel.value !== shared.value) return { entry, commands: [] };
	return { entry: { ...entry, rendered: true }, commands: [{ type: 'mount-presence', presence: entry.presence }] };
}

function presenceSelected<P extends BrnTabsParts>(
	entry: BrnTabsPresenceEntry<P>,
	shared: BrnTabsShared<P>,
): Placed<P, BrnTabsPresenceEntry<P>> {
	switch (entry.policy) {
		case 'once-selected': {
			return brnTabsLazyShown(entry, shared);
		}
		case 'while-selected': {
			const owner: BrnTabsSlotOwner<P> = { kind: 'presence', presence: entry.presence };
			const next = moved(entry.slot, entry.value === shared.value, owner, shared);
			const mounts = entry.slot.kind === 'closed' && next.slot.kind !== 'closed';
			const mount: readonly BrnTabsCommand<P>[] = mounts ? [{ type: 'mount-presence', presence: entry.presence }] : [];
			return { entry: { ...entry, slot: next.slot }, commands: [...mount, ...next.commands] };
		}
		case 'always': {
			const owner: BrnTabsSlotOwner<P> = { kind: 'presence', presence: entry.presence };
			const next = moved(entry.slot, entry.value === shared.value, owner, shared);
			return { entry: { ...entry, slot: next.slot }, commands: next.commands };
		}
	}
}

function panelSelected<P extends BrnTabsParts>(
	entry: BrnTabsPanelEntry<P>,
	shared: BrnTabsShared<P>,
): { readonly entry: BrnTabsPanelEntry<P>; readonly commands: readonly BrnTabsCommand<P>[] } {
	switch (entry.link.kind) {
		case 'presence': {
			return { entry, commands: [] };
		}
		case 'own': {
			const owner: BrnTabsSlotOwner<P> = { kind: 'panel', panel: entry.panel };
			const next = moved(entry.link.slot, entry.value === shared.value, owner, shared);
			return { entry: { ...entry, link: { kind: 'own', slot: next.slot } }, commands: next.commands };
		}
	}
}

export function brnTabsSlotsSelected<P extends BrnTabsParts>(shared: BrnTabsShared<P>): BrnTabsDraft<P> {
	const presences = shared.presences.map((entry) => presenceSelected(entry, shared));
	const panels = shared.panels.map((entry) => panelSelected(entry, shared));
	return {
		shared: {
			...shared,
			presences: presences.map((result) => result.entry),
			panels: panels.map((result) => result.entry),
		},
		commands: [...presences.flatMap((result) => result.commands), ...panels.flatMap((result) => result.commands)],
	};
}

function waited<P extends BrnTabsParts>(slot: BrnTabsSlot, wait: BrnTabsWait<P>): Moved<P> {
	const unchanged: Moved<P> = { slot, commands: [] };
	switch (wait.kind) {
		case 'starting-paint': {
			if (slot.kind !== 'starting' || slot.since !== wait.change || slot.painted) return unchanged;
			return {
				slot: { ...slot, painted: true },
				commands: [{ type: 'await-frame', wait: { ...wait, kind: 'starting-frame' } }],
			};
		}
		case 'starting-frame': {
			if (slot.kind !== 'starting' || slot.since !== wait.change || !slot.painted) return unchanged;
			return { slot: BRN_TABS_OPEN_SLOT, commands: [] };
		}
		case 'ending-animations': {
			if (slot.kind !== 'ending' || slot.since !== wait.change) return unchanged;
			return { slot: BRN_TABS_CLOSED_SLOT, commands: [] };
		}
	}
}

function presenceWaited<P extends BrnTabsParts>(
	entry: BrnTabsPresenceEntry<P>,
	wait: BrnTabsWait<P>,
): Placed<P, BrnTabsPresenceEntry<P>> {
	switch (entry.policy) {
		case 'once-selected': {
			return { entry, commands: [] };
		}
		case 'while-selected': {
			const next = waited(entry.slot, wait);
			const unmounts = entry.slot.kind !== 'closed' && next.slot.kind === 'closed';
			const unmount: readonly BrnTabsCommand<P>[] = unmounts
				? [{ type: 'unmount-presence', presence: entry.presence }]
				: [];
			return { entry: { ...entry, slot: next.slot }, commands: [...next.commands, ...unmount] };
		}
		case 'always': {
			const next = waited(entry.slot, wait);
			return { entry: { ...entry, slot: next.slot }, commands: next.commands };
		}
	}
}

function panelWaited<P extends BrnTabsParts>(
	entry: BrnTabsPanelEntry<P>,
	wait: BrnTabsWait<P>,
): { readonly entry: BrnTabsPanelEntry<P>; readonly commands: readonly BrnTabsCommand<P>[] } {
	switch (entry.link.kind) {
		case 'presence': {
			return { entry, commands: [] };
		}
		case 'own': {
			const next = waited(entry.link.slot, wait);
			return { entry: { ...entry, link: { kind: 'own', slot: next.slot } }, commands: next.commands };
		}
	}
}

export function brnTabsWaitEnded<P extends BrnTabsParts>(
	shared: BrnTabsShared<P>,
	wait: BrnTabsWait<P>,
): BrnTabsDraft<P> {
	const owner = wait.owner;
	switch (owner.kind) {
		case 'panel': {
			const results = shared.panels.map((entry) =>
				entry.panel === owner.panel ? panelWaited(entry, wait) : { entry, commands: [] },
			);
			return {
				shared: { ...shared, panels: results.map((result) => result.entry) },
				commands: results.flatMap((result) => result.commands),
			};
		}
		case 'presence': {
			const results = shared.presences.map((entry) =>
				entry.presence === owner.presence ? presenceWaited(entry, wait) : { entry, commands: [] },
			);
			return {
				shared: { ...shared, presences: results.map((result) => result.entry) },
				commands: results.flatMap((result) => result.commands),
			};
		}
	}
}

export function brnTabsPresenceRendered<P extends BrnTabsParts>(entry: BrnTabsPresenceEntry<P>): boolean {
	switch (entry.policy) {
		case 'once-selected': {
			return entry.rendered;
		}
		case 'while-selected': {
			return entry.slot.kind !== 'closed';
		}
		case 'always': {
			return true;
		}
	}
}

export function brnTabsPresencePlaced<P extends BrnTabsParts>(
	presence: P['presence'],
	value: P['value'],
	policy: BrnTabsSlotPolicy,
	rendered: boolean,
	shared: BrnTabsShared<P>,
): Placed<P, BrnTabsSlotPresenceEntry<P>> {
	const open = value === shared.value;
	const entry: BrnTabsSlotPresenceEntry<P> = { policy, presence, value, slot: brnTabsRestingSlot(open) };
	switch (policy) {
		case 'while-selected': {
			if (open === rendered) return { entry, commands: [] };
			return {
				entry,
				commands: [open ? { type: 'mount-presence', presence } : { type: 'unmount-presence', presence }],
			};
		}
		case 'always': {
			return { entry, commands: rendered ? [] : [{ type: 'mount-presence', presence }] };
		}
	}
}
