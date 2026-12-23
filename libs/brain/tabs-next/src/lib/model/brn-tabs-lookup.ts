import type {
	BrnTabsActivationDirection,
	BrnTabsCommand,
	BrnTabsOrientation,
	BrnTabsPanelEntry,
	BrnTabsParts,
	BrnTabsPlacement,
	BrnTabsShared,
	BrnTabsSlotPresenceEntry,
	BrnTabsState,
	BrnTabsStep,
	BrnTabsTabEntry,
} from './brn-tabs-model';

export interface BrnTabsDraft<P extends BrnTabsParts> {
	readonly shared: BrnTabsShared<P>;
	readonly commands: readonly BrnTabsCommand<P>[];
}

export function brnTabsSharedOf<P extends BrnTabsParts>(state: BrnTabsState<P>): BrnTabsShared<P> {
	return {
		value: state.value,
		control: state.control,
		initial: state.initial,
		orientation: state.orientation,
		activateOnFocus: state.activateOnFocus,
		list: state.list,
		direction: state.direction,
		basis: state.basis,
		tabs: state.tabs,
		hadTabs: state.hadTabs,
		settled: state.settled,
		panels: state.panels,
		presences: state.presences,
		press: state.press,
		presses: state.presses,
		indicators: state.indicators,
		box: state.box,
		asks: state.asks,
		change: state.change,
	};
}

export function brnTabsUnchanged<P extends BrnTabsParts>(state: BrnTabsState<P>): BrnTabsStep<P> {
	return { state, commands: [] };
}

export function brnTabsPatched<P extends BrnTabsParts>(
	state: BrnTabsState<P>,
	patch: Partial<BrnTabsShared<P>>,
	commands: readonly BrnTabsCommand<P>[] = [],
): BrnTabsStep<P> {
	return { state: { ...state, ...patch }, commands };
}

export function brnTabsDrafted<P extends BrnTabsParts>(state: BrnTabsState<P>, draft: BrnTabsDraft<P>): BrnTabsStep<P> {
	return { state: { ...state, ...draft.shared }, commands: draft.commands };
}

export function brnTabsEntryOfValue<P extends BrnTabsParts>(
	tabs: readonly BrnTabsTabEntry<P>[],
	value: P['value'] | null,
): BrnTabsTabEntry<P> | null {
	return tabs.find((entry) => entry.value === value) ?? null;
}

export function brnTabsEntryOfTab<P extends BrnTabsParts>(
	tabs: readonly BrnTabsTabEntry<P>[],
	tab: P['tab'],
): BrnTabsTabEntry<P> | null {
	return tabs.find((entry) => entry.tab === tab) ?? null;
}

export function brnTabsRovingActive<P extends BrnTabsParts>(
	value: P['value'] | null,
	entry: BrnTabsTabEntry<P>,
): boolean {
	return entry.value === value && !entry.disabled;
}

export function brnTabsActiveMarks<P extends BrnTabsParts>(
	shared: BrnTabsShared<P>,
	entry: BrnTabsTabEntry<P>,
	was: boolean,
): readonly BrnTabsCommand<P>[] {
	const is = brnTabsRovingActive(shared.value, entry);
	if (was === is) return [];
	const mark: BrnTabsCommand<P> = { type: 'mark-active', tab: entry.tab, active: is };
	return is && shared.list !== null ? [mark, { type: 'reveal-tab', tab: entry.tab, list: shared.list }] : [mark];
}

export function brnTabsIndexOfTab<P extends BrnTabsParts>(tabs: readonly BrnTabsTabEntry<P>[], tab: P['tab']): number {
	return tabs.findIndex((entry) => entry.tab === tab);
}

export function brnTabsPreviousValue<P extends BrnTabsParts>(shared: BrnTabsShared<P>): P['value'] | null {
	switch (shared.basis.kind) {
		case 'settled': {
			return shared.value;
		}
		case 'awaiting-tab': {
			return shared.basis.from;
		}
	}
}

function comparable(value: unknown): value is number | string {
	return typeof value === 'number' || typeof value === 'string';
}

function byValues(
	from: unknown,
	to: unknown,
	backward: BrnTabsActivationDirection,
	forward: BrnTabsActivationDirection,
): BrnTabsActivationDirection {
	if (!comparable(from) || !comparable(to) || typeof from !== typeof to) return 'none';
	return to > from ? forward : backward;
}

export function brnTabsActivationDirection<P extends BrnTabsParts>(
	from: P['value'] | null,
	to: P['value'] | null,
	orientation: BrnTabsOrientation,
	tabs: readonly BrnTabsTabEntry<P>[],
	placements: readonly BrnTabsPlacement<P>[],
): BrnTabsActivationDirection {
	if (from === null || to === null) return 'none';
	const horizontal = orientation === 'horizontal';
	const backward: BrnTabsActivationDirection = horizontal ? 'left' : 'up';
	const forward: BrnTabsActivationDirection = horizontal ? 'right' : 'down';
	const fromTab = brnTabsEntryOfValue(tabs, from);
	const toTab = brnTabsEntryOfValue(tabs, to);
	if (fromTab === null || toTab === null) {
		return fromTab === toTab ? 'none' : byValues(from, to, backward, forward);
	}
	const fromPlace = placements.find((placement) => placement.tab === fromTab.tab);
	const toPlace = placements.find((placement) => placement.tab === toTab.tab);
	if (fromPlace === undefined || toPlace === undefined) return 'none';
	const before = horizontal ? fromPlace.left : fromPlace.top;
	const after = horizontal ? toPlace.left : toPlace.top;
	if (after < before) return backward;
	if (after > before) return forward;
	return 'none';
}

export function brnTabsActivatesOnFocus<P extends BrnTabsParts>(shared: BrnTabsShared<P>): boolean {
	return shared.activateOnFocus;
}

export function brnTabsSlotPresence<P extends BrnTabsParts>(
	shared: BrnTabsShared<P>,
	presence: P['presence'],
): BrnTabsSlotPresenceEntry<P> | null {
	const entry = shared.presences.find((candidate) => candidate.presence === presence);
	if (entry === undefined) return null;
	switch (entry.policy) {
		case 'once-selected': {
			return null;
		}
		case 'while-selected':
		case 'always': {
			return entry;
		}
	}
}

export function brnTabsInherits<P extends BrnTabsParts>(entry: BrnTabsPanelEntry<P>, presence: P['presence']): boolean {
	switch (entry.link.kind) {
		case 'own': {
			return false;
		}
		case 'presence': {
			return entry.link.presence === presence;
		}
	}
}
