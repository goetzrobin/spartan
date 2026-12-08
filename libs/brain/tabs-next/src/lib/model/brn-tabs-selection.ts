import {
	brnTabsActivationDirection,
	type BrnTabsDraft,
	brnTabsEntryOfValue,
	brnTabsPreviousValue,
} from './brn-tabs-lookup';
import type {
	BrnTabsActivationDirection,
	BrnTabsChangeReason,
	BrnTabsCommand,
	BrnTabsDirectionBasis,
	BrnTabsParts,
	BrnTabsPlacement,
	BrnTabsShared,
} from './brn-tabs-model';
import { brnTabsSlotsSelected } from './brn-tabs-slots';

const SETTLED = { kind: 'settled' } as const;

export function brnTabsMeasured<P extends BrnTabsParts>(shared: BrnTabsShared<P>): BrnTabsDraft<P> {
	if (shared.indicators === 0) return { shared, commands: [] };
	const active = brnTabsEntryOfValue(shared.tabs, shared.value);
	if (active === null || shared.list === null) return { shared: { ...shared, box: null }, commands: [] };
	return { shared, commands: [{ type: 'measure-indicator', tab: active.tab, list: shared.list }] };
}

export function brnTabsSelected<P extends BrnTabsParts>(
	shared: BrnTabsShared<P>,
	value: P['value'] | null,
	direction: BrnTabsActivationDirection,
	basis: BrnTabsDirectionBasis<P>,
): BrnTabsDraft<P> {
	const previous = shared.value;
	if (previous === value) return { shared: { ...shared, direction, basis }, commands: [] };
	const marks: BrnTabsCommand<P>[] = shared.tabs
		.filter((entry) => (entry.value === previous) !== (entry.value === value))
		.map((entry) => ({ type: 'mark-active', tab: entry.tab, active: entry.value === value && !entry.disabled }));
	const slots = brnTabsSlotsSelected<P>({ ...shared, value, direction, basis, change: shared.change + 1 });
	const measured = brnTabsMeasured(slots.shared);
	return { shared: measured.shared, commands: [...marks, ...slots.commands, ...measured.commands] };
}

function automatic<P extends BrnTabsParts>(
	draft: BrnTabsDraft<P>,
	value: P['value'] | null,
	reason: BrnTabsChangeReason,
): BrnTabsDraft<P> {
	const selected = brnTabsSelected(draft.shared, value, 'none', SETTLED);
	return {
		shared: { ...selected.shared, notifiesInitial: false },
		commands: [...draft.commands, ...selected.commands, { type: 'announce-change', value, reason }],
	};
}

function fallbackReason(initial: boolean, disabled: boolean): BrnTabsChangeReason {
	if (initial) return 'initial';
	return disabled ? 'disabled' : 'missing';
}

export function brnTabsResolved<P extends BrnTabsParts>(draft: BrnTabsDraft<P>): BrnTabsDraft<P> {
	const shared = draft.shared;
	if (shared.control === 'controlled' || !shared.settled) return draft;
	if (shared.tabs.length === 0) {
		return shared.value !== null && shared.hadTabs ? automatic(draft, null, 'missing') : draft;
	}
	const selected = brnTabsEntryOfValue(shared.tabs, shared.value);
	const disabled = selected?.disabled ?? false;
	const missing = selected === null && shared.value !== null;
	const atDefault = shared.value === shared.initialDefault;
	const honors = shared.honorsDisabledDefault && (disabled || !atDefault);
	const flagged: BrnTabsDraft<P> = { shared: { ...shared, honorsDisabledDefault: honors }, commands: draft.commands };
	if (honors && disabled && atDefault) return flagged;
	if (disabled || missing) {
		const fallback = shared.tabs.find((entry) => !entry.disabled)?.value ?? null;
		if (shared.value === fallback) return { ...flagged, shared: { ...flagged.shared, notifiesInitial: false } };
		const reason = fallbackReason(shared.notifiesInitial, disabled);
		return brnTabsResolved(automatic(flagged, fallback, reason));
	}
	if (!shared.notifiesInitial || selected === null) return flagged;
	return {
		shared: { ...flagged.shared, notifiesInitial: false },
		commands: [...flagged.commands, { type: 'announce-change', value: shared.value, reason: 'initial' }],
	};
}

export function brnTabsValueSet<P extends BrnTabsParts>(
	shared: BrnTabsShared<P>,
	value: P['value'] | null,
	placements: readonly BrnTabsPlacement<P>[],
): BrnTabsDraft<P> {
	const from = brnTabsPreviousValue(shared);
	if (from === value) return brnTabsSelected(shared, value, shared.direction, SETTLED);
	const direction = brnTabsActivationDirection(from, value, shared.orientation, shared.tabs, placements);
	const awaits = from !== null && value !== null && brnTabsEntryOfValue(shared.tabs, value) === null;
	return brnTabsSelected(shared, value, direction, awaits ? { kind: 'awaiting-tab', from } : SETTLED);
}

export function brnTabsDirectionSettled<P extends BrnTabsParts>(
	shared: BrnTabsShared<P>,
	placements: readonly BrnTabsPlacement<P>[],
): BrnTabsShared<P> {
	switch (shared.basis.kind) {
		case 'settled': {
			return shared;
		}
		case 'awaiting-tab': {
			if (brnTabsEntryOfValue(shared.tabs, shared.value) === null) return shared;
			return {
				...shared,
				basis: SETTLED,
				direction: brnTabsActivationDirection(
					shared.basis.from,
					shared.value,
					shared.orientation,
					shared.tabs,
					placements,
				),
			};
		}
	}
}
