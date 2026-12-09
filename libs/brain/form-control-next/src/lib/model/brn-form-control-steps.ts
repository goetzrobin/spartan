import {
	brnChangeAnnounced,
	brnChangeCanceled,
	brnChangeGoverned,
	brnChangeProposed,
	brnPendingRefused,
	brnProposalRefused,
} from './brn-form-control-changes';
import { brnFieldRendered, brnOwnDisabledReports, brnValueRelays } from './brn-form-control-field';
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
import { brnOwnerTouchListener } from './brn-form-control-owner';
import { brnSettingsAfter } from './brn-form-control-settings';
import { brnSettingsDisabled, brnSettingsOwnDisabled } from './brn-form-control-views';

type Ready<Value, Cause, Change, Touch> = BrnFormControlReady<Value, Cause, Change, Touch>;
type Step<Value, Cause, Change, Touch> = BrnFormControlStep<Value, Cause, Change, Touch>;
type Event<Value, Cause, Change, Touch> = BrnFormControlEvent<Value, Cause, Change, Touch>;

const ACCEPTED: BrnFormControlResult = { decision: 'accepted' };
const IGNORED: BrnFormControlResult = { decision: 'ignored' };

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
				pending: { kind: 'none' },
				proposals: 0,
				label: { kind: 'none' },
			});
		}
		case 'destroyed': {
			return moved({ kind: 'destroyed' });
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
		case 'blurred':
		case 'focus-lost': {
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
	switch (state.focus.kind) {
		case 'blurred': {
			return stay(state);
		}
		case 'focused': {
			const listener = brnOwnerTouchListener(state.owner);
			return moved({ ...state, focus: { kind: 'blurred' }, touched: true }, [
				...(listener === null ? [] : [{ type: 'report-touched' as const, listener }]),
				{ type: 'emit-touched' },
			]);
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
			return brnLabelResolved(state, event.label, context);
		}
		case 'change-proposed': {
			return brnChangeProposed(state, { value: event.value, cause: event.cause, settle: event.settle }, context);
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
			return state.focus.kind === 'focused' ? moved({ ...state, focus: { kind: 'blurred' } }) : stay(state);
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
	readonly own: boolean;
}

function relayedOf<Value, Cause, Change, Touch>(
	state: BrnFormControlState<Value, Cause, Change, Touch>,
): Relayed<Value> | null {
	switch (state.kind) {
		case 'destroyed': {
			return null;
		}
		case 'configuring':
		case 'ready': {
			return { value: state.value, disabled: brnSettingsDisabled(state), own: brnSettingsOwnDisabled(state) };
		}
	}
}

export function nextBrnFormControlState<Value, Cause, Change, Touch>(
	state: BrnFormControlState<Value, Cause, Change, Touch>,
	event: Event<Value, Cause, Change, Touch>,
	context: BrnFormControlContext<Value>,
): Step<Value, Cause, Change, Touch> {
	const step = stepped(state, event, context);
	const before = relayedOf(state);
	const after = relayedOf(step.state);
	if (before === null || after === null) return step;
	const relays: readonly BrnFormControlCommand<Value, Cause, Change, Touch>[] = [
		...(context.equal(before.value, after.value)
			? []
			: brnValueRelays<Value, Cause, Change, Touch>(after.value, context)),
		...(before.disabled === after.disabled ? [] : [{ type: 'relay-disabled' as const, disabled: after.disabled }]),
		...(before.own === after.own ? [] : brnOwnDisabledReports<Value, Cause, Change, Touch>(after.own, context)),
	];
	return relays.length === 0 ? step : { ...step, commands: [...step.commands, ...relays] };
}
