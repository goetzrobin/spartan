import {
	brnTabsActivationDirection,
	brnTabsActiveMarks,
	type BrnTabsDraft,
	brnTabsEntryOfValue,
	brnTabsPreviousValue,
	brnTabsRovingActive,
} from './brn-tabs-lookup';
import type {
	BrnTabsActivationDirection,
	BrnTabsBox,
	BrnTabsChangeReason,
	BrnTabsCommand,
	BrnTabsDirectionBasis,
	BrnTabsInitial,
	BrnTabsParts,
	BrnTabsPlacement,
	BrnTabsShared,
} from './brn-tabs-model';
import { brnTabsSlotsSelected } from './brn-tabs-slots';
import { brnTabsSlotsRested } from './brn-tabs-slots-rest';

const SETTLED = { kind: 'settled' } as const;

export function brnTabsMeasured<P extends BrnTabsParts>(shared: BrnTabsShared<P>): BrnTabsDraft<P> {
	if (shared.indicators === 0) return { shared, commands: [] };
	const active = brnTabsEntryOfValue(shared.tabs, shared.value);
	if (active === null || shared.list === null) return { shared: { ...shared, box: null }, commands: [] };
	return { shared, commands: [{ type: 'measure-indicator', tab: active.tab, list: shared.list }] };
}

function selected<P extends BrnTabsParts>(
	shared: BrnTabsShared<P>,
	value: P['value'] | null,
	direction: BrnTabsActivationDirection,
	basis: BrnTabsDirectionBasis<P>,
	slotsOf: (next: BrnTabsShared<P>) => BrnTabsDraft<P>,
): BrnTabsDraft<P> {
	const previous = shared.value;
	if (previous === value) return { shared: { ...shared, direction, basis }, commands: [] };
	const next: BrnTabsShared<P> = { ...shared, value, direction, basis, change: shared.change + 1 };
	const marks: readonly BrnTabsCommand<P>[] = shared.tabs.flatMap((entry) =>
		brnTabsActiveMarks(next, entry, brnTabsRovingActive(previous, entry)),
	);
	const slots = slotsOf(next);
	const measured = brnTabsMeasured(slots.shared);
	return { shared: measured.shared, commands: [...marks, ...slots.commands, ...measured.commands] };
}

export function brnTabsSelected<P extends BrnTabsParts>(
	shared: BrnTabsShared<P>,
	value: P['value'] | null,
	direction: BrnTabsActivationDirection,
	basis: BrnTabsDirectionBasis<P>,
): BrnTabsDraft<P> {
	return selected(shared, value, direction, basis, brnTabsSlotsSelected);
}

function automaticallySelected<P extends BrnTabsParts>(
	shared: BrnTabsShared<P>,
	value: P['value'] | null,
	reason: BrnTabsChangeReason,
): BrnTabsDraft<P> {
	switch (reason) {
		case 'initial': {
			return selected(shared, value, 'none', SETTLED, brnTabsSlotsRested);
		}
		case 'none':
		case 'disabled':
		case 'missing': {
			return selected(shared, value, 'none', SETTLED, brnTabsSlotsSelected);
		}
	}
}

const ESTABLISHED = { kind: 'established' } as const;

export function brnTabsChosen<P extends BrnTabsParts>(initial: BrnTabsInitial<P>): BrnTabsInitial<P> {
	switch (initial.kind) {
		case 'implicit-pending': {
			return ESTABLISHED;
		}
		case 'explicit-held':
		case 'established': {
			return initial;
		}
	}
}

function validated<P extends BrnTabsParts>(
	initial: BrnTabsInitial<P>,
	value: P['value'] | null,
	disabled: boolean,
): BrnTabsInitial<P> {
	switch (initial.kind) {
		case 'explicit-held': {
			return !disabled && value === initial.value ? ESTABLISHED : initial;
		}
		case 'implicit-pending':
		case 'established': {
			return initial;
		}
	}
}

function holds<P extends BrnTabsParts>(initial: BrnTabsInitial<P>, value: P['value'] | null): boolean {
	switch (initial.kind) {
		case 'explicit-held': {
			return value === initial.value;
		}
		case 'implicit-pending':
		case 'established': {
			return false;
		}
	}
}

function automatic<P extends BrnTabsParts>(
	draft: BrnTabsDraft<P>,
	value: P['value'] | null,
	reason: BrnTabsChangeReason,
): BrnTabsDraft<P> {
	const next = automaticallySelected(draft.shared, value, reason);
	return {
		shared: { ...next.shared, initial: brnTabsChosen(next.shared.initial) },
		commands: [...draft.commands, ...next.commands, { type: 'announce-change', value, reason }],
	};
}

function fallbackReason(pending: boolean, disabled: boolean): BrnTabsChangeReason {
	if (pending) return 'initial';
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
	const pending = shared.initial.kind === 'implicit-pending';
	const initial = validated(shared.initial, shared.value, disabled);
	const flagged: BrnTabsDraft<P> = { shared: { ...shared, initial }, commands: draft.commands };
	if (disabled && holds(initial, shared.value)) return flagged;
	if (disabled || missing) {
		const fallback = shared.tabs.find((entry) => !entry.disabled)?.value ?? null;
		if (shared.value === fallback)
			return { ...flagged, shared: { ...flagged.shared, initial: brnTabsChosen(initial) } };
		return brnTabsResolved(automatic(flagged, fallback, fallbackReason(pending, disabled)));
	}
	if (!pending || selected === null) return flagged;
	return {
		shared: { ...flagged.shared, initial: brnTabsChosen(initial) },
		commands: [...flagged.commands, { type: 'announce-change', value: shared.value, reason: 'initial' }],
	};
}

export function brnTabsFirstValue<P extends BrnTabsParts>(
	shared: BrnTabsShared<P>,
	value: P['value'] | null,
): BrnTabsDraft<P> {
	return brnTabsSelected(shared, value, 'none', SETTLED);
}

function sameBox(before: BrnTabsBox | null, after: BrnTabsBox | null): boolean {
	if (before === null || after === null) return before === after;
	return (
		before.left === after.left &&
		before.right === after.right &&
		before.top === after.top &&
		before.bottom === after.bottom &&
		before.width === after.width &&
		before.height === after.height
	);
}

export function brnTabsIndicatorMeasured<P extends BrnTabsParts>(
	shared: BrnTabsShared<P>,
	tab: P['tab'],
	list: P['list'],
	box: BrnTabsBox | null,
): BrnTabsShared<P> {
	const active = brnTabsEntryOfValue(shared.tabs, shared.value);
	if (shared.indicators === 0 || active === null || active.tab !== tab || shared.list !== list) return shared;
	return sameBox(shared.box, box) ? shared : { ...shared, box };
}

export function brnTabsValueSet<P extends BrnTabsParts>(
	shared: BrnTabsShared<P>,
	value: P['value'] | null,
	placements: readonly BrnTabsPlacement<P>[],
): BrnTabsDraft<P> {
	const from = brnTabsPreviousValue(shared);
	if (from === value) {
		return brnTabsSelected(shared, value, shared.value === value ? shared.direction : 'none', SETTLED);
	}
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
