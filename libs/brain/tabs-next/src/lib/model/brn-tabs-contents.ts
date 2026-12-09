import type { BrnTabsEvent } from './brn-tabs-events';
import { type BrnTabsDraft, brnTabsSlotPresence } from './brn-tabs-lookup';
import type {
	BrnTabsPanelEntry,
	BrnTabsPanelLink,
	BrnTabsPanelValue,
	BrnTabsParts,
	BrnTabsPresenceEntry,
	BrnTabsShared,
	BrnTabsSlotPolicy,
	BrnTabsSlotPresenceEntry,
} from './brn-tabs-model';
import { brnTabsLazyShown, brnTabsPresencePlaced, brnTabsPresenceRendered, brnTabsRestingSlot } from './brn-tabs-slots';

type Sent<P extends BrnTabsParts, Type extends BrnTabsEvent<P>['type']> = Extract<BrnTabsEvent<P>, { type: Type }>;
type Lazy<P extends BrnTabsParts> = Extract<BrnTabsPresenceEntry<P>, { policy: 'once-selected' }>;

const UNCHANGED = [] as const;

function unsettled<P extends BrnTabsParts>(
	shared: BrnTabsShared<P>,
	patch: Partial<BrnTabsShared<P>>,
): BrnTabsDraft<P> {
	return {
		shared: { ...shared, ...patch, settled: false },
		commands: shared.settled ? [{ type: 'settle-after-render' }] : UNCHANGED,
	};
}

function lazyOf<P extends BrnTabsParts>(entry: BrnTabsPresenceEntry<P>, panel: P['panel']): Lazy<P> | null {
	switch (entry.policy) {
		case 'once-selected': {
			return entry.panel === panel ? entry : null;
		}
		case 'while-selected':
		case 'always': {
			return null;
		}
	}
}

function followed<P extends BrnTabsParts>(draft: BrnTabsDraft<P>, panel: P['panel']): BrnTabsDraft<P> {
	const results = draft.shared.presences.map((entry) => {
		const lazy = lazyOf(entry, panel);
		return lazy === null ? { entry, commands: UNCHANGED } : brnTabsLazyShown(lazy, draft.shared);
	});
	return {
		shared: { ...draft.shared, presences: results.map((result) => result.entry) },
		commands: [...draft.commands, ...results.flatMap((result) => result.commands)],
	};
}

export function brnTabsPanelAdded<P extends BrnTabsParts>(
	shared: BrnTabsShared<P>,
	event: Sent<P, 'panel-added'>,
): BrnTabsDraft<P> {
	if (shared.panels.some((entry) => entry.panel === event.panel)) return { shared, commands: [] };
	const presence = event.presence === null ? null : brnTabsSlotPresence(shared, event.presence);
	switch (event.value.kind) {
		case 'inherited': {
			if (presence === null) return { shared, commands: [] };
			const link: BrnTabsPanelLink<P> = { kind: 'presence', presence: presence.presence, inherited: true };
			const entry: BrnTabsPanelEntry<P> = { panel: event.panel, value: presence.value, id: event.id, link };
			return unsettled(shared, { panels: [...shared.panels, entry] });
		}
		case 'own': {
			const value = event.value.value;
			const link: BrnTabsPanelLink<P> =
				event.presence === null
					? { kind: 'own', slot: brnTabsRestingSlot(value === shared.value) }
					: { kind: 'presence', presence: event.presence, inherited: false };
			return unsettled(shared, { panels: [...shared.panels, { panel: event.panel, value, id: event.id, link }] });
		}
	}
}

type Relinked<P extends BrnTabsParts> = Pick<BrnTabsPanelEntry<P>, 'value' | 'link'>;

function bareRelinked<P extends BrnTabsParts>(
	shared: BrnTabsShared<P>,
	before: BrnTabsPanelEntry<P>,
	value: BrnTabsPanelValue<P>,
): Relinked<P> {
	switch (value.kind) {
		case 'inherited': {
			return before;
		}
		case 'own': {
			if (before.value === value.value) return before;
			return { value: value.value, link: { kind: 'own', slot: brnTabsRestingSlot(value.value === shared.value) } };
		}
	}
}

function relinked<P extends BrnTabsParts>(
	shared: BrnTabsShared<P>,
	before: BrnTabsPanelEntry<P>,
	value: BrnTabsPanelValue<P>,
): Relinked<P> {
	const link = before.link;
	switch (link.kind) {
		case 'own': {
			return bareRelinked(shared, before, value);
		}
		case 'presence': {
			const presence = value.kind === 'inherited' ? brnTabsSlotPresence(shared, link.presence) : null;
			switch (value.kind) {
				case 'inherited': {
					return { value: presence === null ? before.value : presence.value, link: { ...link, inherited: true } };
				}
				case 'own': {
					return { value: value.value, link: { ...link, inherited: false } };
				}
			}
		}
	}
}

export function brnTabsPanelChanged<P extends BrnTabsParts>(
	shared: BrnTabsShared<P>,
	event: Sent<P, 'panel-input-changed'>,
): BrnTabsDraft<P> {
	const before = shared.panels.find((entry) => entry.panel === event.panel);
	if (before === undefined) return { shared, commands: [] };
	const next: BrnTabsPanelEntry<P> = { ...before, ...relinked(shared, before, event.value), id: event.id };
	const panels = shared.panels.map((entry) => (entry === before ? next : entry));
	return followed({ shared: { ...shared, panels }, commands: [] }, event.panel);
}

export function brnTabsPanelRemoved<P extends BrnTabsParts>(
	shared: BrnTabsShared<P>,
	panel: P['panel'],
): BrnTabsShared<P> {
	return { ...shared, panels: shared.panels.filter((entry) => entry.panel !== panel) };
}

export function brnTabsPresenceAdded<P extends BrnTabsParts>(
	shared: BrnTabsShared<P>,
	event: Sent<P, 'presence-added'>,
): BrnTabsDraft<P> {
	if (shared.presences.some((entry) => entry.presence === event.presence)) return { shared, commands: [] };
	const placed = brnTabsPresencePlaced(event.presence, event.value, event.policy, false, shared);
	return { shared: { ...shared, presences: [...shared.presences, placed.entry] }, commands: placed.commands };
}

export function brnTabsLazyAdded<P extends BrnTabsParts>(
	shared: BrnTabsShared<P>,
	event: Sent<P, 'lazy-added'>,
): BrnTabsDraft<P> {
	const known = shared.presences.some((entry) => entry.presence === event.presence);
	if (known || !shared.panels.some((entry) => entry.panel === event.panel)) return { shared, commands: [] };
	const placed = brnTabsLazyShown(
		{ policy: 'once-selected', presence: event.presence, panel: event.panel, rendered: false },
		shared,
	);
	return { shared: { ...shared, presences: [...shared.presences, placed.entry] }, commands: placed.commands };
}

function inherits<P extends BrnTabsParts>(entry: BrnTabsPanelEntry<P>, presence: P['presence']): boolean {
	switch (entry.link.kind) {
		case 'own': {
			return false;
		}
		case 'presence': {
			return entry.link.inherited && entry.link.presence === presence;
		}
	}
}

function replaced<P extends BrnTabsParts>(
	shared: BrnTabsShared<P>,
	before: BrnTabsSlotPresenceEntry<P>,
	value: P['value'],
	policy: BrnTabsSlotPolicy,
): BrnTabsDraft<P> {
	const kept = before.value === value && before.slot.kind !== 'closed';
	const placed = brnTabsPresencePlaced(before.presence, value, policy, brnTabsPresenceRendered(before), shared);
	const next: BrnTabsSlotPresenceEntry<P> = kept ? { ...placed.entry, slot: before.slot } : placed.entry;
	const commands = kept ? placed.commands.filter((command) => command.type === 'mount-presence') : placed.commands;
	const inheriting = shared.panels.filter((entry) => inherits(entry, before.presence) && entry.value !== value);
	const draft: BrnTabsDraft<P> = {
		shared: {
			...shared,
			presences: shared.presences.map((entry) => (entry === before ? next : entry)),
			panels: shared.panels.map((entry) => (inheriting.includes(entry) ? { ...entry, value } : entry)),
		},
		commands,
	};
	return inheriting.reduce<BrnTabsDraft<P>>((result, entry) => followed(result, entry.panel), draft);
}

export function brnTabsPresenceChanged<P extends BrnTabsParts>(
	shared: BrnTabsShared<P>,
	event: Sent<P, 'presence-input-changed'>,
): BrnTabsDraft<P> {
	const before = brnTabsSlotPresence(shared, event.presence);
	return before === null ? { shared, commands: [] } : replaced(shared, before, event.value, event.policy);
}

export function brnTabsPresenceRemoved<P extends BrnTabsParts>(
	shared: BrnTabsShared<P>,
	presence: P['presence'],
): BrnTabsShared<P> {
	return { ...shared, presences: shared.presences.filter((entry) => entry.presence !== presence) };
}
