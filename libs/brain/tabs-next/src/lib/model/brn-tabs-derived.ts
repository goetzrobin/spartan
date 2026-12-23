import { brnTabsEntryOfTab, brnTabsEntryOfValue, brnTabsIndexOfTab, brnTabsSlotPresence } from './brn-tabs-lookup';
import {
	BRN_TABS_CLOSED_SLOT,
	type BrnTabsBox,
	type BrnTabsPanelEntry,
	type BrnTabsPanelStatus,
	type BrnTabsParts,
	type BrnTabsSlot,
	type BrnTabsState,
} from './brn-tabs-model';

export const BRN_TABS_NO_INDEX = -1;

export function brnTabsUnsettled<P extends BrnTabsParts>(state: BrnTabsState<P>): boolean {
	return state.kind !== 'destroyed' && !state.settled;
}

export function brnTabsRegistered<P extends BrnTabsParts>(state: BrnTabsState<P>): readonly P['tab'][] {
	return state.tabs.map((entry) => entry.tab);
}

export function brnTabsRegisteredPanels<P extends BrnTabsParts>(state: BrnTabsState<P>): readonly P['panel'][] {
	return state.panels.map((entry) => entry.panel);
}

export function brnTabsActiveTab<P extends BrnTabsParts>(state: BrnTabsState<P>): P['tab'] | null {
	return brnTabsEntryOfValue(state.tabs, state.value)?.tab ?? null;
}

export function brnTabsTabActive<P extends BrnTabsParts>(state: BrnTabsState<P>, value: P['value']): boolean {
	return state.value === value;
}

export function brnTabsTabSelected<P extends BrnTabsParts>(state: BrnTabsState<P>, tab: P['tab']): boolean {
	const entry = brnTabsEntryOfTab(state.tabs, tab);
	return entry !== null && entry.value === state.value;
}

export function brnTabsPanelIdOfTab<P extends BrnTabsParts>(state: BrnTabsState<P>, tab: P['tab']): string | null {
	const entry = brnTabsEntryOfTab(state.tabs, tab);
	return entry === null ? null : brnTabsPanelIdFor(state, entry.value);
}

export function brnTabsPanelEntryOf<P extends BrnTabsParts>(
	state: BrnTabsState<P>,
	panel: P['panel'],
): BrnTabsPanelEntry<P> | null {
	return state.panels.find((candidate) => candidate.panel === panel) ?? null;
}

type Standing<P extends BrnTabsParts> = Pick<BrnTabsPanelEntry<P>, 'value' | 'link'>;

function standing<P extends BrnTabsParts>(
	state: BrnTabsState<P>,
	panel: P['panel'],
	around: P['presence'] | null,
): Standing<P> | null {
	const entry = brnTabsPanelEntryOf(state, panel);
	if (entry !== null) return entry;
	const presence = around === null ? null : brnTabsSlotPresence(state, around);
	if (presence === null) return null;
	return { value: presence.value, link: { kind: 'presence', presence: presence.presence } };
}

export function brnTabsPanelOpen<P extends BrnTabsParts>(
	state: BrnTabsState<P>,
	panel: P['panel'],
	around: P['presence'] | null,
): boolean {
	const entry = standing(state, panel, around);
	return entry !== null && entry.value === state.value;
}

export function brnTabsTabIdOfPanel<P extends BrnTabsParts>(
	state: BrnTabsState<P>,
	panel: P['panel'],
	around: P['presence'] | null,
): string | null {
	const entry = standing(state, panel, around);
	return entry === null ? null : brnTabsTabIdFor(state, entry.value);
}

export function brnTabsPanelIdFor<P extends BrnTabsParts>(state: BrnTabsState<P>, value: P['value']): string | null {
	return state.panels.filter((entry) => entry.value === value).at(-1)?.id ?? null;
}

export function brnTabsTabIdFor<P extends BrnTabsParts>(state: BrnTabsState<P>, value: P['value']): string | null {
	return brnTabsEntryOfValue(state.tabs, value)?.id ?? null;
}

export function brnTabsPanelIndex<P extends BrnTabsParts>(state: BrnTabsState<P>, panel: P['panel']): number {
	return state.panels.findIndex((entry) => entry.panel === panel);
}

function presenceSlot<P extends BrnTabsParts>(state: BrnTabsState<P>, presence: P['presence']): BrnTabsSlot {
	return brnTabsSlotPresence(state, presence)?.slot ?? BRN_TABS_CLOSED_SLOT;
}

export function brnTabsPanelSlot<P extends BrnTabsParts>(
	state: BrnTabsState<P>,
	panel: P['panel'],
	around: P['presence'] | null,
): BrnTabsSlot {
	const entry = standing(state, panel, around);
	if (entry === null) return BRN_TABS_CLOSED_SLOT;
	switch (entry.link.kind) {
		case 'own': {
			return entry.link.slot;
		}
		case 'presence': {
			return presenceSlot(state, entry.link.presence);
		}
	}
}

export function brnTabsSlotMounted(slot: BrnTabsSlot): boolean {
	switch (slot.kind) {
		case 'closed': {
			return false;
		}
		case 'starting':
		case 'open':
		case 'ending': {
			return true;
		}
	}
}

export function brnTabsSlotStatus(slot: BrnTabsSlot): BrnTabsPanelStatus {
	switch (slot.kind) {
		case 'closed':
		case 'open': {
			return 'idle';
		}
		case 'starting': {
			return 'starting';
		}
		case 'ending': {
			return 'ending';
		}
	}
}

export function brnTabsTabDisabled<P extends BrnTabsParts>(state: BrnTabsState<P>, tab: P['tab']): boolean {
	return brnTabsEntryOfTab(state.tabs, tab)?.disabled ?? false;
}

export function brnTabsIndicatorShown(box: BrnTabsBox | null): boolean {
	return box !== null && box.width > 0 && box.height > 0;
}

export function brnTabsTabIndex<P extends BrnTabsParts>(state: BrnTabsState<P>, tab: P['tab']): number {
	return brnTabsIndexOfTab(state.tabs, tab);
}
