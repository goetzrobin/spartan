import {
	brnChangeAnnounced,
	brnChangeCanceled,
	brnChangeGoverned,
	brnChangeProposed,
	brnPendingRefused,
	brnProposalRefused,
} from './brn-form-control-changes';
import { brnFieldRendered, brnOwnDisabledReports, brnValueRelayed } from './brn-form-control-field';
import { brnLabelResolved } from './brn-form-control-label';
import type {
	BrnFormControlCommand,
	BrnFormControlConfiguring,
	BrnFormControlContext,
	BrnFormControlEvent,
	BrnFormControlReady,
	BrnFormControlResult,
	BrnFormControlState,
	BrnFormControlStep,
} from './brn-form-control-model';
import { brnPopupClosed, brnPopupOpened, brnTouchedCommands } from './brn-form-control-popup';
import { brnSettingsAfter } from './brn-form-control-settings';
import { brnFormWriteSeen, brnValueSourceOf } from './brn-form-control-source';
import { brnSettingsDisabled, brnSettingsOwnDisabled } from './brn-form-control-views';

type Ready<Value, Cause, Change, Touch> = BrnFormControlReady<Value, Cause, Change, Touch>;
type Step<Value, Cause, Change, Touch> = BrnFormControlStep<Value, Cause, Change, Touch>;
type Event<Value, Cause, Change, Touch> = BrnFormControlEvent<Value, Cause, Change, Touch>;

const ACCEPTED: BrnFormControlResult = { decision: 'accepted' };
const IGNORED: BrnFormControlResult = { decision: 'ignored' };
const FIELD_BLURRED = [{ type: 'report-field-blurred' }] as const;

function stay<Value, Cause, Change, Touch>(
	state: BrnFormControlState<Value, Cause, Change, Touch>,
): Step<Value, Cause, Change, Touch> {
	return { state, commands: [], result: IGNORED };
}

function moved<Value, Cause, Change, Touch>(
	state: BrnFormControlState<Value, Cause, Change, Touch>,
	commands: readonly BrnFormControlCommand<Value, Cause, Change, Touch>[] = [],
): Step<Value, Cause, Change, Touch> {
	return { state, commands, result: ACCEPTED };
}

function configuring<Value, Cause, Change, Touch>(
	state: BrnFormControlConfiguring<Value, Change, Touch>,
	event: Event<Value, Cause, Change, Touch>,
	context: BrnFormControlContext<Value>,
): Step<Value, Cause, Change, Touch> {
	switch (event.type) {
		case 'default-value-input-changed': {
			return state.owner.kind === 'self'
				? moved({ ...state, value: event.value, initialValue: event.value })
				: stay(state);
		}
		case 'field-render-passed': {
			return brnFieldRendered(state, context);
		}
		case 'initialised': {
			return moved({
				...state,
				kind: 'ready',
				touched: false,
				focus: { kind: 'blurred' },
				popup: 'closed',
				pending: { kind: 'none' },
				proposals: 0,
				label: { kind: 'none' },
			});
		}
		case 'destroyed': {
			return moved({ kind: 'destroyed' });
		}
		case 'blurred': {
			return { ...stay(state), commands: FIELD_BLURRED };
		}
		case 'value-input-changed':
		case 'form-value-written':
		case 'program-value-set':
		case 'disabled-input-changed':
		case 'form-disabled-changed':
		case 'governor-disabled-changed':
		case 'field-disabled-changed':
		case 'readonly-input-changed':
		case 'form-change-registered':
		case 'form-touch-registered':
		case 'id-input-changed':
		case 'rendered':
		case 'label-resolved':
		case 'change-proposed':
		case 'change-canceled':
		case 'change-announced':
		case 'change-governed':
		case 'focused':
		case 'focus-lost':
		case 'popup-opened':
		case 'popup-closed': {
			const change = brnSettingsAfter(state, event, context);
			if (change === null) return stay(state);
			const next = { ...state, ...change };
			return moved({ ...next, initialValue: next.value });
		}
	}
}

function settingsChanged<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
	event: Event<Value, Cause, Change, Touch>,
	context: BrnFormControlContext<Value>,
): Step<Value, Cause, Change, Touch> {
	const change = brnSettingsAfter(state, event, context);
	if (change === null) return stay(state);
	const next: Ready<Value, Cause, Change, Touch> = { ...state, ...change };
	const now = brnSettingsDisabled(next);
	if (brnSettingsDisabled(state) === now) return moved(next);
	const settled: Ready<Value, Cause, Change, Touch> = now ? { ...next, focus: { kind: 'blurred' } } : next;
	const unfocused: readonly BrnFormControlCommand<Value, Cause, Change, Touch>[] =
		now && state.focus.kind === 'focused' ? [{ type: 'report-field-unfocused' }] : [];
	switch (settled.label.kind) {
		case 'none': {
			return moved(settled, unfocused);
		}
		case 'marked': {
			return moved(settled, [...unfocused, { type: 'mark-label', id: settled.label.id, disabled: now }]);
		}
	}
}

function blurred<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
): Step<Value, Cause, Change, Touch> {
	if (state.popup === 'open') return stay(state);
	switch (state.focus.kind) {
		case 'blurred': {
			return { ...stay(state), commands: FIELD_BLURRED };
		}
		case 'focused': {
			return moved({ ...state, focus: { kind: 'blurred' }, touched: true }, brnTouchedCommands(state));
		}
	}
}

function destroyed<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
): Step<Value, Cause, Change, Touch> {
	const refused = brnPendingRefused(state);
	switch (state.label.kind) {
		case 'none': {
			return moved({ kind: 'destroyed' }, refused);
		}
		case 'marked': {
			return moved({ kind: 'destroyed' }, [
				...refused,
				{ type: 'unmark-label', id: state.label.id, generated: state.label.generated },
			]);
		}
	}
}

function unready<Value, Cause, Change, Touch>(
	state: BrnFormControlState<Value, Cause, Change, Touch>,
	event: Event<Value, Cause, Change, Touch>,
): Step<Value, Cause, Change, Touch> | null {
	return event.type === 'change-proposed'
		? { state, commands: brnProposalRefused(event.settle), result: IGNORED }
		: null;
}

function ready<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
	event: Event<Value, Cause, Change, Touch>,
	context: BrnFormControlContext<Value>,
): Step<Value, Cause, Change, Touch> {
	switch (event.type) {
		case 'value-input-changed':
		case 'form-value-written':
		case 'program-value-set':
		case 'disabled-input-changed':
		case 'form-disabled-changed':
		case 'governor-disabled-changed':
		case 'field-disabled-changed':
		case 'readonly-input-changed':
		case 'form-change-registered':
		case 'form-touch-registered': {
			return settingsChanged(state, event, context);
		}
		case 'default-value-input-changed':
		case 'initialised': {
			return stay(state);
		}
		case 'id-input-changed': {
			return moved(state, [{ type: 'await-render' }]);
		}
		case 'rendered': {
			return moved(state, [{ type: 'resolve-label' }]);
		}
		case 'label-resolved': {
			return brnLabelResolved(state, event.label, event.fieldLabelId);
		}
		case 'change-proposed': {
			const { value, reason, cause, settle } = event;
			return brnChangeProposed(state, { value, reason, cause, settle }, context);
		}
		case 'change-canceled': {
			return brnChangeCanceled(state, event.id, context);
		}
		case 'change-announced': {
			return brnChangeAnnounced(state, event.id, context);
		}
		case 'change-governed': {
			return brnChangeGoverned(state, event.id, event.taken, context);
		}
		case 'focused': {
			return brnSettingsDisabled(state)
				? stay(state)
				: moved({ ...state, focus: { kind: 'focused', visible: event.visible } });
		}
		case 'blurred': {
			return blurred(state);
		}
		case 'focus-lost': {
			if (state.focus.kind !== 'focused') return stay(state);
			return moved({ ...state, focus: { kind: 'blurred' } }, [{ type: 'report-field-unfocused' }]);
		}
		case 'popup-opened': {
			return brnPopupOpened(state);
		}
		case 'popup-closed': {
			return brnPopupClosed(state, event.reason);
		}
		case 'field-render-passed': {
			return brnFieldRendered(state, context);
		}
		case 'destroyed': {
			return destroyed(state);
		}
	}
}

function stepped<Value, Cause, Change, Touch>(
	state: BrnFormControlState<Value, Cause, Change, Touch>,
	event: Event<Value, Cause, Change, Touch>,
	context: BrnFormControlContext<Value>,
): Step<Value, Cause, Change, Touch> {
	switch (state.kind) {
		case 'destroyed': {
			return unready(state, event) ?? stay(state);
		}
		case 'configuring': {
			return unready(state, event) ?? configuring(state, event, context);
		}
		case 'ready': {
			return ready(state, event, context);
		}
	}
}

interface Relayed<Value> {
	readonly value: Value;
	readonly disabled: boolean;
	readonly readonly: boolean;
	readonly own: boolean;
}

function relayedOf<Value, Cause, Change, Touch>(
	state: BrnFormControlConfiguring<Value, Change, Touch> | Ready<Value, Cause, Change, Touch>,
): Relayed<Value> {
	return {
		value: state.value,
		disabled: brnSettingsDisabled(state),
		readonly: state.readonly,
		own: brnSettingsOwnDisabled(state),
	};
}

export function nextBrnFormControlState<Value, Cause, Change, Touch>(
	state: BrnFormControlState<Value, Cause, Change, Touch>,
	event: Event<Value, Cause, Change, Touch>,
	context: BrnFormControlContext<Value>,
): Step<Value, Cause, Change, Touch> {
	const raw = stepped(state, event, context);
	if (state.kind === 'destroyed' || raw.state.kind === 'destroyed') return raw;
	const written = brnFormWriteSeen(state, raw.state, event);
	const step = { ...raw, state: written.state, commands: [...raw.commands, ...written.commands] };
	const before = relayedOf(state);
	const after = relayedOf(written.state);
	const valued = context.equal(before.value, after.value)
		? step
		: brnValueRelayed(step, written.state, context, brnValueSourceOf(event));
	const relays: readonly BrnFormControlCommand<Value, Cause, Change, Touch>[] = [
		...(before.disabled === after.disabled ? [] : [{ type: 'relay-disabled' as const, disabled: after.disabled }]),
		...(before.readonly === after.readonly ? [] : [{ type: 'relay-readonly' as const, readonly: after.readonly }]),
		...(before.own === after.own ? [] : brnOwnDisabledReports<Value, Cause, Change, Touch>(after.own, context)),
	];
	return relays.length === 0 ? valued : { ...valued, commands: [...valued.commands, ...relays] };
}
