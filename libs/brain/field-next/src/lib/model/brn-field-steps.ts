import {
	brnFieldChanged,
	brnFieldCommitted,
	brnFieldIdleOf,
	brnFieldInterrupted,
	brnFieldTimerCanceled,
	brnFieldValidatorDeferred,
	brnFieldValidatorReturned,
	brnFieldValidityRead,
} from './brn-field-commit';
import { brnFieldFormsStep } from './brn-field-forms';
import type {
	BrnFieldCommand,
	BrnFieldContext,
	BrnFieldEvent,
	BrnFieldLive,
	BrnFieldResult,
	BrnFieldState,
	BrnFieldStep,
} from './brn-field-model';
import { brnFieldNameOf } from './brn-field-reads';
import { brnFieldSettingsAfter } from './brn-field-settings';
import { brnFieldValuesEqual } from './brn-field-validity';
import { brnFieldModeOf } from './brn-field-views';

type Live<Handle> = BrnFieldLive<Handle>;
type Step<Handle> = BrnFieldStep<Handle>;
type Event<Handle> = BrnFieldEvent<Handle>;
type Command<Handle> = BrnFieldCommand<Handle>;

const ACCEPTED: BrnFieldResult = { decision: 'accepted' };
const IGNORED: BrnFieldResult = { decision: 'ignored' };

function stay<Handle>(state: BrnFieldState<Handle>): Step<Handle> {
	return { state, commands: [], result: IGNORED };
}

function moved<Handle>(state: BrnFieldState<Handle>, commands: readonly Command<Handle>[] = []): Step<Handle> {
	return { state, commands, result: ACCEPTED };
}

function after<Handle>(before: readonly Command<Handle>[], step: Step<Handle>): Step<Handle> {
	return { state: step.state, commands: [...before, ...step.commands], result: ACCEPTED };
}

function errorCleared<Handle>(state: Live<Handle>): readonly Command<Handle>[] {
	const name = brnFieldNameOf(state);
	return name === null ? [] : [{ type: 'clear-form-error', name }];
}

function registered<Handle>(
	state: Live<Handle>,
	event: Extract<Event<Handle>, { readonly type: 'control-registered' }>,
): Step<Handle> {
	const control = { kind: 'registered' as const, source: event.source, name: event.name, handle: event.handle };
	const replaces = state.control.kind === 'registered' && state.control.source !== event.source;
	const base = replaces ? brnFieldInterrupted(state) : state;
	const initialValue =
		state.initialValue.kind === 'captured' ? state.initialValue : ({ kind: 'captured', value: event.value } as const);
	return moved({ ...base, control, initialValue, filled: event.filled }, replaces ? brnFieldTimerCanceled(state) : []);
}

function valueChanged<Handle>(
	state: Live<Handle>,
	event: Extract<Event<Handle>, { readonly type: 'control-value-changed' }>,
	context: BrnFieldContext,
): Step<Handle> {
	switch (state.source.kind) {
		case 'forms': {
			return state.filled === event.filled ? stay(state) : moved({ ...state, filled: event.filled });
		}
		case 'native': {
			const dirty =
				state.initialValue.kind === 'captured' && !brnFieldValuesEqual(event.value, state.initialValue.value);
			const next = { ...state, filled: event.filled, dirty, markedDirty: state.markedDirty || dirty };
			return after(errorCleared(state), brnFieldChanged(next, event.value, context));
		}
	}
}

function blurred<Handle>(state: Live<Handle>, value: unknown, context: BrnFieldContext): Step<Handle> {
	switch (state.source.kind) {
		case 'forms': {
			return state.focused ? moved({ ...state, focused: false }) : stay(state);
		}
		case 'native': {
			const next = { ...state, focused: false, touched: true };
			return brnFieldModeOf(state, context) === 'onBlur' ? brnFieldCommitted(next, value, false, context) : moved(next);
		}
	}
}

function live<Handle>(state: Live<Handle>, event: Event<Handle>, context: BrnFieldContext): Step<Handle> {
	switch (event.type) {
		case 'name-input-changed':
		case 'disabled-input-changed':
		case 'invalid-input-changed':
		case 'touched-input-changed':
		case 'dirty-input-changed':
		case 'validation-mode-input-changed':
		case 'debounce-input-changed': {
			const next = brnFieldSettingsAfter(state, event);
			return next === null ? stay(state) : moved(next);
		}
		case 'control-registered': {
			return registered(state, event);
		}
		case 'control-unregistered': {
			if (state.control.kind !== 'registered' || state.control.source !== event.source) return stay(state);
			return moved({ ...brnFieldInterrupted(state), control: { kind: 'none' } }, brnFieldTimerCanceled(state));
		}
		case 'control-focused': {
			return state.focused ? stay(state) : moved({ ...state, focused: true });
		}
		case 'control-blurred': {
			return blurred(state, event.value, context);
		}
		case 'control-value-changed': {
			return valueChanged(state, event, context);
		}
		case 'control-committed': {
			if (state.source.kind === 'forms') return stay(state);
			return brnFieldCommitted({ ...state, touched: true }, event.value, false, context);
		}
		case 'form-submitted': {
			if (state.source.kind === 'forms') return brnFieldFormsStep(state, { type: 'forms-submitted' });
			return brnFieldCommitted({ ...state, submitted: true, markedDirty: true }, event.value, false, context);
		}
		case 'validation-requested': {
			if (state.source.kind === 'forms') return brnFieldFormsStep(state, event);
			return brnFieldCommitted({ ...state, markedDirty: true }, event.value, false, context);
		}
		case 'forms-observed':
		case 'forms-released':
		case 'forms-submitted':
		case 'forms-reset': {
			return brnFieldFormsStep(state, event);
		}
		case 'debounce-elapsed': {
			if (state.kind !== 'debouncing') return stay(state);
			return brnFieldCommitted(brnFieldIdleOf(state), state.awaited, false, context);
		}
		case 'validity-read': {
			return brnFieldValidityRead(state, event, context);
		}
		case 'validator-deferred': {
			return brnFieldValidatorDeferred(state, event, context);
		}
		case 'validator-returned': {
			return brnFieldValidatorReturned(state, event);
		}
		case 'validator-failed': {
			if (state.kind !== 'validating' || event.id !== state.id) return stay(state);
			return moved(brnFieldIdleOf(state));
		}
		case 'destroyed': {
			return moved({ kind: 'destroyed' }, brnFieldTimerCanceled(state));
		}
	}
}

export function nextBrnFieldState<Handle>(
	state: BrnFieldState<Handle>,
	event: Event<Handle>,
	context: BrnFieldContext,
): Step<Handle> {
	switch (state.kind) {
		case 'idle':
		case 'debouncing':
		case 'validating': {
			return live(state, event, context);
		}
		case 'destroyed': {
			return stay(state);
		}
	}
}
