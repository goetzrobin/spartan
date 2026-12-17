import type { BrnTabsDraft } from './brn-tabs-lookup';
import type {
	BrnTabsCommand,
	BrnTabsPanelEntry,
	BrnTabsParts,
	BrnTabsPresenceEntry,
	BrnTabsShared,
} from './brn-tabs-model';
import { brnTabsLazyShown, brnTabsPresencePlaced, brnTabsPresenceRendered, brnTabsRestingSlot } from './brn-tabs-slots';

interface Rested<P extends BrnTabsParts> {
	readonly entry: BrnTabsPresenceEntry<P>;
	readonly commands: readonly BrnTabsCommand<P>[];
}

function presenceRested<P extends BrnTabsParts>(entry: BrnTabsPresenceEntry<P>, shared: BrnTabsShared<P>): Rested<P> {
	switch (entry.policy) {
		case 'once-selected': {
			return brnTabsLazyShown(entry, shared);
		}
		case 'while-selected':
		case 'always': {
			return brnTabsPresencePlaced(entry.presence, entry.value, entry.policy, brnTabsPresenceRendered(entry), shared);
		}
	}
}

function panelRested<P extends BrnTabsParts>(
	entry: BrnTabsPanelEntry<P>,
	shared: BrnTabsShared<P>,
): BrnTabsPanelEntry<P> {
	switch (entry.link.kind) {
		case 'presence': {
			return entry;
		}
		case 'own': {
			return { ...entry, link: { kind: 'own', slot: brnTabsRestingSlot(entry.value === shared.value) } };
		}
	}
}

export function brnTabsSlotsRested<P extends BrnTabsParts>(shared: BrnTabsShared<P>): BrnTabsDraft<P> {
	const presences = shared.presences.map((entry) => presenceRested(entry, shared));
	return {
		shared: {
			...shared,
			presences: presences.map((result) => result.entry),
			panels: shared.panels.map((entry) => panelRested(entry, shared)),
		},
		commands: presences.flatMap((result) => result.commands),
	};
}
