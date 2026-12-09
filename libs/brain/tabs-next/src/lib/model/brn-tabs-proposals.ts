import type { BrnTabsEvent } from './brn-tabs-events';
import {
	brnTabsActivatesOnFocus,
	brnTabsActivationDirection,
	brnTabsDrafted,
	brnTabsEntryOfTab,
	brnTabsEntryOfValue,
	brnTabsIndexOfTab,
	brnTabsPatched,
	brnTabsSharedOf,
	brnTabsUnchanged,
} from './brn-tabs-lookup';
import type {
	BrnTabsCommand,
	BrnTabsControl,
	BrnTabsParts,
	BrnTabsPlacement,
	BrnTabsPress,
	BrnTabsShared,
	BrnTabsState,
	BrnTabsStep,
	BrnTabsTabEntry,
} from './brn-tabs-model';
import { brnTabsChosen, brnTabsResolved, brnTabsSelected } from './brn-tabs-selection';

const NO_PRESS = { kind: 'none' } as const;
const SETTLED = { kind: 'settled' } as const;

type Resting<P extends BrnTabsParts> = Extract<BrnTabsState<P>, { kind: 'resting' }>;

function proposed<P extends BrnTabsParts>(
	state: Resting<P>,
	shared: BrnTabsShared<P>,
	value: P['value'],
	tab: P['tab'] | null,
	source: P['source'] | null,
	placements: readonly BrnTabsPlacement<P>[],
): BrnTabsStep<P> {
	const ask = state.asks + 1;
	const direction = brnTabsActivationDirection(shared.value, value, shared.orientation, shared.tabs, placements);
	return {
		state: { ...shared, kind: 'asking', asks: ask, proposal: { value, tab, direction, source } },
		commands: [{ type: 'ask-change', ask, value, direction, source }],
	};
}

function keyAnnounced<P extends BrnTabsParts>(
	state: BrnTabsState<P>,
	event: Extract<BrnTabsEvent<P>, { type: 'tab-pressed' }>,
): readonly BrnTabsCommand<P>[] {
	if (event.modified || state.list === null) return [];
	switch (event.via) {
		case 'pointer':
		case 'script': {
			return [];
		}
		case 'key': {
			return [{ type: 'announce-key-activation', list: state.list, index: brnTabsIndexOfTab(state.tabs, event.tab) }];
		}
	}
}

export function brnTabsTabPressed<P extends BrnTabsParts>(
	state: BrnTabsState<P>,
	event: Extract<BrnTabsEvent<P>, { type: 'tab-pressed' }>,
): BrnTabsStep<P> {
	switch (state.kind) {
		case 'unbound':
		case 'asking':
		case 'destroyed': {
			return brnTabsUnchanged(state);
		}
		case 'resting': {
			const entry = brnTabsEntryOfTab(state.tabs, event.tab);
			const press = state.press;
			const repeated = event.via === 'pointer' && press.kind === 'activated' && press.tab === event.tab;
			if (entry === null || entry.disabled || repeated) return brnTabsPatched(state, { press: NO_PRESS });
			if (entry.value !== state.value) {
				const shared: BrnTabsShared<P> = { ...brnTabsSharedOf(state), press: NO_PRESS };
				const step = proposed(state, shared, entry.value, entry.tab, event.source, event.placements);
				return { state: step.state, commands: [...keyAnnounced(state, event), ...step.commands] };
			}
			return brnTabsPatched(state, { press: NO_PRESS }, [{ type: 'emit-activated', value: entry.value }]);
		}
	}
}

function secondaryHeld<P extends BrnTabsParts>(press: BrnTabsPress<P>, tab: P['tab']): boolean {
	switch (press.kind) {
		case 'secondary-down': {
			return press.tab === tab;
		}
		case 'none':
		case 'primary-down':
		case 'primary-released':
		case 'activated': {
			return false;
		}
	}
}

export function brnTabsTabFocused<P extends BrnTabsParts>(
	state: BrnTabsState<P>,
	event: Extract<BrnTabsEvent<P>, { type: 'tab-focused' }>,
): BrnTabsStep<P> {
	switch (state.kind) {
		case 'unbound':
		case 'asking':
		case 'destroyed': {
			return brnTabsUnchanged(state);
		}
		case 'resting': {
			const entry = brnTabsEntryOfTab(state.tabs, event.tab);
			if (entry === null || entry.disabled || entry.value === state.value) return brnTabsUnchanged(state);
			if (!brnTabsActivatesOnFocus(state) || secondaryHeld(state.press, event.tab)) return brnTabsUnchanged(state);
			return proposed(state, brnTabsSharedOf(state), entry.value, entry.tab, event.source, event.placements);
		}
	}
}

function selectable<P extends BrnTabsParts>(control: BrnTabsControl, entry: BrnTabsTabEntry<P> | null): boolean {
	if (entry !== null) return !entry.disabled;
	switch (control) {
		case 'controlled': {
			return true;
		}
		case 'uncontrolled': {
			return false;
		}
	}
}

export function brnTabsProgramSelected<P extends BrnTabsParts>(
	state: BrnTabsState<P>,
	value: P['value'],
	placements: readonly BrnTabsPlacement<P>[],
): BrnTabsStep<P> {
	switch (state.kind) {
		case 'unbound':
		case 'asking':
		case 'destroyed': {
			return brnTabsUnchanged(state);
		}
		case 'resting': {
			const entry = brnTabsEntryOfValue(state.tabs, value);
			if (state.value === value || !selectable(state.control, entry)) return brnTabsUnchanged(state);
			return proposed(state, brnTabsSharedOf(state), value, null, null, placements);
		}
	}
}

export function brnTabsChangeCancelled<P extends BrnTabsParts>(state: BrnTabsState<P>, ask: number): BrnTabsStep<P> {
	switch (state.kind) {
		case 'unbound':
		case 'resting':
		case 'destroyed': {
			return brnTabsUnchanged(state);
		}
		case 'asking': {
			if (state.asks !== ask) return brnTabsUnchanged(state);
			return { state: { ...brnTabsSharedOf(state), kind: 'resting' }, commands: [] };
		}
	}
}

function activatedPress<P extends BrnTabsParts>(press: BrnTabsPress<P>, tab: P['tab'] | null): BrnTabsPress<P> {
	switch (press.kind) {
		case 'primary-down':
		case 'primary-released': {
			return press.tab === tab ? { kind: 'activated', tab: press.tab } : press;
		}
		case 'none':
		case 'secondary-down':
		case 'activated': {
			return press;
		}
	}
}

export function brnTabsPointerDown<P extends BrnTabsParts>(
	state: BrnTabsState<P>,
	tab: P['tab'],
	primary: boolean,
): BrnTabsStep<P> {
	const presses = state.presses + 1;
	const press: BrnTabsPress<P> = primary ? { kind: 'primary-down', tab } : { kind: 'secondary-down', tab };
	return brnTabsPatched(state, { press, presses }, [{ type: 'watch-pointer-end', press: presses }]);
}

function released<P extends BrnTabsParts>(press: BrnTabsPress<P>): BrnTabsPress<P> {
	switch (press.kind) {
		case 'primary-down': {
			return { kind: 'primary-released', tab: press.tab };
		}
		case 'none':
		case 'secondary-down': {
			return NO_PRESS;
		}
		case 'primary-released':
		case 'activated': {
			return press;
		}
	}
}

export function brnTabsPointerEnded<P extends BrnTabsParts>(state: BrnTabsState<P>, press: number): BrnTabsStep<P> {
	if (state.presses !== press) return brnTabsUnchanged(state);
	return brnTabsPatched(state, { press: released(state.press) });
}

export function brnTabsChangeAnswered<P extends BrnTabsParts>(state: BrnTabsState<P>, ask: number): BrnTabsStep<P> {
	switch (state.kind) {
		case 'unbound':
		case 'resting':
		case 'destroyed': {
			return brnTabsUnchanged(state);
		}
		case 'asking': {
			if (state.asks !== ask) return brnTabsUnchanged(state);
			const proposal = state.proposal;
			const shared: BrnTabsShared<P> = {
				...brnTabsSharedOf(state),
				press: activatedPress(state.press, proposal.tab),
			};
			const emits: readonly BrnTabsCommand<P>[] = [
				{ type: 'emit-value-change', value: proposal.value },
				...(proposal.tab === null ? [] : [{ type: 'emit-activated' as const, value: proposal.value }]),
			];
			const resting: Resting<P> = { ...shared, kind: 'resting' };
			if (shared.control === 'controlled') return { state: resting, commands: emits };
			const chosen: BrnTabsShared<P> = { ...shared, initial: brnTabsChosen(shared.initial) };
			const selected = brnTabsSelected(chosen, proposal.value, proposal.direction, SETTLED);
			const resolved = brnTabsResolved({ shared: selected.shared, commands: [...selected.commands, ...emits] });
			return brnTabsDrafted(resting, resolved);
		}
	}
}
