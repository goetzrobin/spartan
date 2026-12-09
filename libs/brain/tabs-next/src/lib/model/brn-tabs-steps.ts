import type { BrnTabsEvent } from './brn-tabs-events';
import {
	type BrnTabsDraft,
	brnTabsDrafted,
	brnTabsPatched,
	brnTabsSharedOf,
	brnTabsUnchanged,
} from './brn-tabs-lookup';
import type { BrnTabsInitial, BrnTabsParts, BrnTabsShared, BrnTabsState, BrnTabsStep } from './brn-tabs-model';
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
	brnTabsPanelAdded,
	brnTabsPanelChanged,
	brnTabsPanelRemoved,
	brnTabsPartsSettled,
	brnTabsPresenceAdded,
	brnTabsPresenceChanged,
	brnTabsPresenceRemoved,
	brnTabsTabAdded,
	brnTabsTabChanged,
	brnTabsTabRemoved,
} from './brn-tabs-registry';
import { brnTabsMeasured, brnTabsResolved, brnTabsValueSet } from './brn-tabs-selection';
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
			return brnTabsDrafted(state, brnTabsValueSet({ ...brnTabsSharedOf(state), initial }, value, []));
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
			return draftStep(state, brnTabsValueSet({ ...shared, control: 'controlled' }, event.value, event.placements));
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
		case 'activation-mode-input-changed': {
			return brnTabsPatched(state, { activationMode: event.mode });
		}
		case 'activate-on-focus-input-changed': {
			return brnTabsPatched(state, { activateOnFocus: event.value });
		}
		case 'list-added': {
			return draftStep(state, brnTabsMeasured({ ...shared, list: event.list }));
		}
		case 'list-removed': {
			return shared.list === event.list ? brnTabsPatched(state, { list: null, box: null }) : brnTabsUnchanged(state);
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
		case 'parts-settled': {
			return draftStep(state, brnTabsPartsSettled(shared, event.placements, event.panels));
		}
		case 'tab-pointer-down': {
			return brnTabsPointerDown(state, event.tab, event.primary);
		}
		case 'pointer-ended': {
			return brnTabsPatched(state, { press: brnTabsPointerEnded(state.press) });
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
		case 'presence-input-changed': {
			return draftStep(state, brnTabsPresenceChanged(shared, event.presence, event.value, event.policy));
		}
		case 'presence-removed': {
			return sharedStep(state, brnTabsPresenceRemoved(shared, event.presence));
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
			return brnTabsPatched(state, { box: shared.indicators === 0 ? null : event.box });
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
			return live(state, event);
		}
	}
}
