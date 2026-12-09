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
	type BrnTabsWait,
} from './brn-tabs-model';

interface Moved<P extends BrnTabsParts> {
	readonly slot: BrnTabsSlot;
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
			return panels.find((entry) => entry.presence === owner.presence)?.panel ?? null;
		}
	}
}

function moved<P extends BrnTabsParts>(
	slot: BrnTabsSlot,
	open: boolean,
	owner: BrnTabsSlotOwner<P>,
	change: number,
	panels: readonly BrnTabsPanelEntry<P>[],
): Moved<P> {
	if (open) {
		if (slot.mounted) {
			return { slot: slot.status === 'ending' ? { ...slot, status: 'idle', since: change } : slot, commands: [] };
		}
		const wait: BrnTabsWait<P> = { kind: 'starting-paint', change, owner };
		return {
			slot: { mounted: true, status: 'starting', since: change },
			commands: [{ type: 'await-frame', wait }],
		};
	}
	if (!slot.mounted || slot.status === 'ending') return { slot, commands: [] };
	const wait: BrnTabsWait<P> = { kind: 'ending-animations', change, owner };
	return {
		slot: { mounted: true, status: 'ending', since: change },
		commands: [{ type: 'await-animations', wait, panel: panelOf(panels, owner) }],
	};
}

function presenceSelected<P extends BrnTabsParts>(
	entry: BrnTabsPresenceEntry<P>,
	shared: BrnTabsShared<P>,
): { readonly entry: BrnTabsPresenceEntry<P>; readonly commands: readonly BrnTabsCommand<P>[] } {
	const open = entry.value === shared.value;
	const mount: readonly BrnTabsCommand<P>[] =
		open && !entry.rendered ? [{ type: 'mount-presence', presence: entry.presence }] : [];
	switch (entry.policy) {
		case 'once-selected': {
			return { entry: { ...entry, rendered: entry.rendered || open }, commands: mount };
		}
		case 'always':
		case 'while-selected': {
			const next = moved(
				entry.slot,
				open,
				{ kind: 'presence', presence: entry.presence },
				shared.change,
				shared.panels,
			);
			return {
				entry: { ...entry, rendered: entry.rendered || open, slot: next.slot },
				commands: [...mount, ...next.commands],
			};
		}
	}
}

export function brnTabsSlotsSelected<P extends BrnTabsParts>(shared: BrnTabsShared<P>): BrnTabsDraft<P> {
	const presences = shared.presences.map((entry) => presenceSelected(entry, shared));
	const panels = shared.panels.map((entry) => {
		if (entry.presence !== null) return { entry, commands: [] };
		const next = moved<P>(
			entry.slot,
			entry.value === shared.value,
			{ kind: 'panel', panel: entry.panel },
			shared.change,
			shared.panels,
		);
		return { entry: { ...entry, slot: next.slot }, commands: next.commands };
	});
	return {
		shared: {
			...shared,
			presences: presences.map((result) => result.entry),
			panels: panels.map((result) => result.entry),
		},
		commands: [...presences.flatMap((result) => result.commands), ...panels.flatMap((result) => result.commands)],
	};
}

function ended(slot: BrnTabsSlot, wait: BrnTabsWait<BrnTabsParts>): BrnTabsSlot {
	if (slot.since !== wait.change) return slot;
	switch (wait.kind) {
		case 'starting-paint': {
			return slot;
		}
		case 'starting-frame': {
			return slot.status === 'starting' ? { ...slot, status: 'idle' } : slot;
		}
		case 'ending-animations': {
			return slot.status === 'ending' ? { ...BRN_TABS_CLOSED_SLOT, since: slot.since } : slot;
		}
	}
}

function slotOf<P extends BrnTabsParts>(shared: BrnTabsShared<P>, owner: BrnTabsSlotOwner<P>): BrnTabsSlot | null {
	switch (owner.kind) {
		case 'panel': {
			return shared.panels.find((entry) => entry.panel === owner.panel && entry.presence === null)?.slot ?? null;
		}
		case 'presence': {
			return shared.presences.find((entry) => entry.presence === owner.presence)?.slot ?? null;
		}
	}
}

function painted<P extends BrnTabsParts>(shared: BrnTabsShared<P>, wait: BrnTabsWait<P>): BrnTabsDraft<P> {
	const slot = slotOf(shared, wait.owner);
	if (slot?.since !== wait.change || slot.status !== 'starting') return { shared, commands: [] };
	return { shared, commands: [{ type: 'await-frame', wait: { ...wait, kind: 'starting-frame' } }] };
}

export function brnTabsWaitEnded<P extends BrnTabsParts>(
	shared: BrnTabsShared<P>,
	wait: BrnTabsWait<P>,
): BrnTabsDraft<P> {
	const owner = wait.owner;
	if (wait.kind === 'starting-paint') return painted(shared, wait);
	switch (owner.kind) {
		case 'panel': {
			return {
				shared: {
					...shared,
					panels: shared.panels.map((entry) =>
						entry.panel === owner.panel && entry.presence === null
							? { ...entry, slot: ended(entry.slot, wait) }
							: entry,
					),
				},
				commands: [],
			};
		}
		case 'presence': {
			const before = shared.presences.find((entry) => entry.presence === owner.presence);
			if (before === undefined) return { shared, commands: [] };
			const slot = ended(before.slot, wait);
			const unmounts = !slot.mounted && before.rendered && before.policy === 'while-selected';
			const after: BrnTabsPresenceEntry<P> = { ...before, slot, rendered: before.rendered && !unmounts };
			return {
				shared: { ...shared, presences: shared.presences.map((entry) => (entry === before ? after : entry)) },
				commands: unmounts ? [{ type: 'unmount-presence', presence: before.presence }] : [],
			};
		}
	}
}

export function brnTabsPresencePlaced<P extends BrnTabsParts>(
	seed: Pick<BrnTabsPresenceEntry<P>, 'presence' | 'value' | 'policy' | 'panel'>,
	rendered: boolean,
	shared: BrnTabsShared<P>,
): { readonly entry: BrnTabsPresenceEntry<P>; readonly commands: readonly BrnTabsCommand<P>[] } {
	const presence = seed.presence;
	const open = seed.value === shared.value;
	const wanted = seed.policy === 'always' || open || (seed.policy === 'once-selected' && rendered);
	const entry: BrnTabsPresenceEntry<P> = {
		presence,
		value: seed.value,
		policy: seed.policy,
		panel: seed.panel,
		rendered: wanted,
		slot: brnTabsRestingSlot(open),
	};
	if (wanted === rendered) return { entry, commands: [] };
	return {
		entry,
		commands: [wanted ? { type: 'mount-presence', presence } : { type: 'unmount-presence', presence }],
	};
}
