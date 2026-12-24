import type { BrnTimeOutcome } from '@spartan-ng/brain/core';
import {
	brnTabsLazyAdded,
	brnTabsPanelAdded,
	brnTabsPanelChanged,
	brnTabsPanelRemoved,
	brnTabsPresenceAdded,
	brnTabsPresenceChanged,
	brnTabsPresenceRemoved,
} from './brn-tabs-contents';
import type { BrnTabsEvent } from './brn-tabs-events';
import {
	type BrnTabsDraft,
	brnTabsDrafted,
	brnTabsPatched,
	brnTabsSharedOf,
	brnTabsUnchanged,
} from './brn-tabs-lookup';
import type {
	BrnTabsInitial,
	BrnTabsParts,
	BrnTabsShared,
	BrnTabsState,
	BrnTabsStep,
	BrnTabsWait,
} from './brn-tabs-model';
import {
	brnTabsChangeAnswered,
	brnTabsChangeCancelled,
	brnTabsPointerDown,
	brnTabsPointerEnded,
	brnTabsProgramSelected,
	brnTabsTabFocused,
	brnTabsTabPressed,
} from './brn-tabs-proposals';
import {
	brnTabsPartsMoved,
	brnTabsPartsSettled,
	brnTabsTabAdded,
	brnTabsTabChanged,
	brnTabsTabRemoved,
} from './brn-tabs-registry';
import { brnTabsMountDue, brnTabsQueuedFirst, brnTabsUnmountDue } from './brn-tabs-rendering';
import {
	brnTabsChosen,
	brnTabsFirstValue,
	brnTabsIndicatorMeasured,
	brnTabsMeasured,
	brnTabsResolved,
	brnTabsValueSet,
} from './brn-tabs-selection';
import { brnTabsWaitEnded } from './brn-tabs-slots';

type Live<P extends BrnTabsParts> = Exclude<BrnTabsState<P>, { kind: 'destroyed' }>;

function defaultValueInputChanged<P extends BrnTabsParts>(state: Live<P>, value: P['value'] | null): BrnTabsStep<P> {
	switch (state.kind) {
		case 'resting':
		case 'asking': {
			return defaultValueInputUnbound(state);
		}
		case 'unbound': {
			const initial: BrnTabsInitial<P> = { kind: 'explicit-held', value };
			if (state.control === 'controlled') return brnTabsPatched(state, { initial });
			return brnTabsDrafted(state, brnTabsFirstValue({ ...brnTabsSharedOf(state), initial }, value));
		}
	}
}

function defaultValueInputUnbound<P extends BrnTabsParts>(state: Live<P>): BrnTabsStep<P> {
	switch (state.kind) {
		case 'resting':
		case 'asking': {
			if (state.control === 'controlled') return brnTabsUnchanged(state);
			return brnTabsPatched(state, {}, [{ type: 'warn-default-value-changed' }]);
		}
		case 'unbound': {
			return brnTabsUnchanged(state);
		}
	}
}

function valueInputChanged<P extends BrnTabsParts>(
	state: Live<P>,
	event: Extract<BrnTabsEvent<P>, { type: 'value-input-changed' }>,
): BrnTabsStep<P> {
	const shared: BrnTabsShared<P> = {
		...brnTabsSharedOf(state),
		control: 'controlled',
		initial: brnTabsChosen(state.initial),
	};
	switch (state.kind) {
		case 'unbound': {
			return brnTabsDrafted(state, brnTabsFirstValue(shared, event.value));
		}
		case 'resting':
		case 'asking': {
			return brnTabsDrafted(state, brnTabsValueSet(shared, event.value, event.placements));
		}
	}
}

function inputsBound<P extends BrnTabsParts>(state: Live<P>): BrnTabsStep<P> {
	switch (state.kind) {
		case 'resting':
		case 'asking': {
			return brnTabsUnchanged(state);
		}
		case 'unbound': {
			return { state: { ...brnTabsSharedOf(state), kind: 'resting' }, commands: [] };
		}
	}
}

function sharedStep<P extends BrnTabsParts>(state: Live<P>, shared: BrnTabsShared<P>): BrnTabsStep<P> {
	return { state: { ...state, ...shared }, commands: [] };
}

function draftStep<P extends BrnTabsParts>(state: Live<P>, draft: BrnTabsDraft<P>): BrnTabsStep<P> {
	return brnTabsDrafted(state, draft);
}

function live<P extends BrnTabsParts>(state: Live<P>, event: BrnTabsEvent<P>): BrnTabsStep<P> {
	const shared = brnTabsSharedOf(state);
	switch (event.type) {
		case 'inputs-bound': {
			return inputsBound(state);
		}
		case 'value-input-changed': {
			return valueInputChanged(state, event);
		}
		case 'value-input-unbound': {
			return draftStep(state, brnTabsResolved({ shared: { ...shared, control: 'uncontrolled' }, commands: [] }));
		}
		case 'default-value-input-changed': {
			return defaultValueInputChanged(state, event.value);
		}
		case 'default-value-input-unbound': {
			return defaultValueInputUnbound(state);
		}
		case 'orientation-input-changed': {
			return brnTabsPatched(state, { orientation: event.orientation });
		}
		case 'activate-on-focus-input-changed': {
			return brnTabsPatched(state, { activateOnFocus: event.value });
		}
		case 'list-added': {
			return draftStep(state, brnTabsMeasured({ ...shared, list: event.list, activateOnFocus: false }));
		}
		case 'list-removed': {
			return shared.list === event.list
				? brnTabsPatched(state, { list: null, box: null, activateOnFocus: false })
				: brnTabsUnchanged(state);
		}
		case 'tab-added': {
			return draftStep(
				state,
				brnTabsTabAdded(shared, { tab: event.tab, value: event.value, disabled: event.disabled, id: event.id }),
			);
		}
		case 'tab-input-changed': {
			return draftStep(
				state,
				brnTabsTabChanged(shared, { tab: event.tab, value: event.value, disabled: event.disabled, id: event.id }),
			);
		}
		case 'tab-removed': {
			return draftStep(state, brnTabsTabRemoved(shared, event.tab));
		}
		case 'parts-moved': {
			return draftStep(state, brnTabsPartsMoved(shared));
		}
		case 'parts-settled': {
			return draftStep(state, brnTabsPartsSettled(shared, event.placements, event.panels));
		}
		case 'tab-pointer-down': {
			return brnTabsPointerDown(state, event.tab, event.primary);
		}
		case 'pointer-ended': {
			return brnTabsPointerEnded(state, event.press);
		}
		case 'tab-focused': {
			return brnTabsTabFocused(state, event);
		}
		case 'tab-pressed': {
			return brnTabsTabPressed(state, event);
		}
		case 'program-select': {
			return brnTabsProgramSelected(state, event.value, event.placements);
		}
		case 'change-cancelled': {
			return brnTabsChangeCancelled(state, event.ask);
		}
		case 'change-answered': {
			return brnTabsChangeAnswered(state, event.ask);
		}
		case 'panel-added': {
			return draftStep(state, brnTabsPanelAdded(shared, event));
		}
		case 'panel-input-changed': {
			return draftStep(state, brnTabsPanelChanged(shared, event));
		}
		case 'panel-removed': {
			return sharedStep(state, brnTabsPanelRemoved(shared, event.panel));
		}
		case 'presence-added': {
			return draftStep(state, brnTabsPresenceAdded(shared, event));
		}
		case 'lazy-added': {
			return draftStep(state, brnTabsLazyAdded(shared, event));
		}
		case 'presence-input-changed': {
			return draftStep(state, brnTabsPresenceChanged(shared, event));
		}
		case 'presence-removed': {
			return sharedStep(state, brnTabsPresenceRemoved(shared, event.presence));
		}
		case 'mount-due': {
			return draftStep(state, brnTabsMountDue(shared, event.presence));
		}
		case 'unmount-due': {
			return draftStep(state, brnTabsUnmountDue(shared, event.presence));
		}
		case 'wait-ended': {
			return draftStep(state, brnTabsWaitEnded(shared, event.wait));
		}
		case 'indicator-added': {
			return draftStep(state, brnTabsMeasured({ ...shared, indicators: shared.indicators + 1 }));
		}
		case 'indicator-removed': {
			const indicators = Math.max(0, shared.indicators - 1);
			return brnTabsPatched(state, { indicators, box: indicators === 0 ? null : shared.box });
		}
		case 'layout-changed': {
			return draftStep(state, brnTabsMeasured(shared));
		}
		case 'indicator-measured': {
			const measured = brnTabsIndicatorMeasured(shared, event.tab, event.list, event.box);
			return measured === shared ? brnTabsUnchanged(state) : sharedStep(state, measured);
		}
		case 'destroyed': {
			return { state: { ...shared, kind: 'destroyed' }, commands: [] };
		}
	}
}

export function nextBrnTabsState<P extends BrnTabsParts>(
	state: BrnTabsState<P>,
	event: BrnTabsEvent<P>,
): BrnTabsStep<P> {
	switch (state.kind) {
		case 'destroyed': {
			return brnTabsUnchanged(state);
		}
		case 'unbound':
		case 'resting':
		case 'asking': {
			return brnTabsQueuedFirst(live(state, event));
		}
	}
}

export function brnTabsWaitEndEvent<P extends BrnTabsParts>(
	wait: BrnTabsWait<P>,
	outcome: BrnTimeOutcome,
): BrnTabsEvent<P> {
	switch (outcome) {
		case 'completed':
		case 'interrupted':
		case 'refused': {
			return { type: 'wait-ended', wait };
		}
	}
}
