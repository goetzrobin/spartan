import {
	type BrnTabsDraft,
	brnTabsDrafted,
	brnTabsPatched,
	brnTabsSharedOf,
	brnTabsUnchanged,
} from './brn-tabs-lookup';
import type {
	BrnTabsEvent,
	BrnTabsParts,
	BrnTabsPress,
	BrnTabsShared,
	BrnTabsState,
	BrnTabsStep,
} from './brn-tabs-model';
import {
	brnTabsChangeAnswered,
	brnTabsChangeCancelled,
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

function valueInputChanged<P extends BrnTabsParts>(
	state: Live<P>,
	event: Extract<BrnTabsEvent<P>, { type: 'value-input-changed' }>,
): BrnTabsStep<P> {
	const shared = brnTabsSharedOf(state);
	if (event.value === undefined) {
		return brnTabsDrafted(state, brnTabsResolved({ shared: { ...shared, control: 'uncontrolled' }, commands: [] }));
	}
	return brnTabsDrafted(state, brnTabsValueSet({ ...shared, control: 'controlled' }, event.value, event.placements));
}

function defaultValueInputChanged<P extends BrnTabsParts>(
	state: Live<P>,
	value: P['value'] | null | undefined,
): BrnTabsStep<P> {
	switch (state.kind) {
		case 'resting':
		case 'asking': {
			if (state.control === 'controlled') return brnTabsUnchanged(state);
			return brnTabsPatched(state, {}, [{ type: 'warn-default-value-changed' }]);
		}
		case 'unbound': {
			if (value === undefined) return brnTabsUnchanged(state);
			const flags = { initialDefault: value, notifiesInitial: false, honorsDisabledDefault: true };
			if (state.control === 'controlled') return brnTabsPatched(state, flags);
			return brnTabsDrafted(state, brnTabsValueSet({ ...brnTabsSharedOf(state), ...flags }, value, []));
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

function pointerEnded<P extends BrnTabsParts>(press: BrnTabsPress<P>): BrnTabsPress<P> {
	switch (press.kind) {
		case 'none': {
			return press;
		}
		case 'pointer': {
			return press.held ? { ...press, held: false } : press;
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
		case 'default-value-input-changed': {
			return defaultValueInputChanged(state, event.value);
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
			return brnTabsPatched(
				state,
				{ press: { kind: 'pointer', tab: event.tab, held: true, primary: event.primary, activated: false } },
				[{ type: 'watch-pointer-end' }],
			);
		}
		case 'pointer-ended': {
			return brnTabsPatched(state, { press: pointerEnded(state.press) });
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
			return draftStep(state, brnTabsPanelAdded(shared, event.panel, event.value, event.id, event.presence));
		}
		case 'panel-input-changed': {
			return sharedStep(state, brnTabsPanelChanged(shared, event.panel, event.value, event.id));
		}
		case 'panel-removed': {
			return sharedStep(state, brnTabsPanelRemoved(shared, event.panel));
		}
		case 'presence-added': {
			return draftStep(state, brnTabsPresenceAdded(shared, event.presence, event.value, event.policy));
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
