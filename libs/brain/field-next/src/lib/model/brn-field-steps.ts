import {
	brnFieldChanged,
	brnFieldCommitted,
	brnFieldCustomRestored,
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
	return moved(
		{ ...base, control, initialValue, seen: event.value, filled: event.filled },
		replaces ? brnFieldTimerCanceled(state) : [],
	);
}

function valueChanged<Handle>(
	state: Live<Handle>,
	event: Extract<Event<Handle>, { readonly type: 'control-value-changed' }>,
	context: BrnFieldContext,
): Step<Handle> {
	switch (state.source.kind) {
		case 'forms': {
			if (state.filled === event.filled && brnFieldValuesEqual(state.seen, event.value)) return stay(state);
			return moved({ ...state, seen: event.value, filled: event.filled });
		}
		case 'native': {
			if (state.filled === event.filled && brnFieldValuesEqual(state.seen, event.value)) return stay(state);
			const dirty =
				state.initialValue.kind === 'captured' && !brnFieldValuesEqual(event.value, state.initialValue.value);
			const next = {
				...state,
				seen: event.value,
				filled: event.filled,
				dirty,
				markedDirty: state.markedDirty || dirty,
			};
			if (next.kind === 'committing') return moved(next, errorCleared(state));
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

function settled<Handle>(
	state: Live<Handle>,
	event: Extract<Event<Handle>, { readonly type: 'control-settled' }>,
	context: BrnFieldContext,
): Step<Handle> {
	if (state.source.kind === 'forms' || brnFieldModeOf(state, context) !== 'onBlur') return stay(state);
	if (brnFieldValuesEqual(event.value, event.blurred)) return stay(state);
	if (state.initialValue.kind === 'captured' && brnFieldValuesEqual(event.value, state.initialValue.value)) {
		return stay(state);
	}
	return brnFieldCommitted(state, event.value, false, context);
}

function waited<Handle>(state: Live<Handle>, value: unknown, context: BrnFieldContext): Step<Handle> {
	switch (state.kind) {
		case 'idle':
		case 'validating': {
			return stay(state);
		}
		case 'debouncing': {
			return brnFieldCommitted(brnFieldIdleOf(state), state.awaited, false, context);
		}
		case 'committing': {
			return brnFieldCommitted(brnFieldIdleOf(state), value, false, context);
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
			const released =
				state.source.kind === 'forms' ? { source: { kind: 'native' as const }, submitted: false, revealed: false } : {};
			return moved(
				{ ...brnFieldInterrupted(state), ...released, control: { kind: 'none' } },
				brnFieldTimerCanceled(state),
			);
		}
		case 'control-focused': {
			return state.focused ? stay(state) : moved({ ...state, focused: true });
		}
		case 'control-disabled': {
			return state.focused ? moved({ ...state, focused: false }) : stay(state);
		}
		case 'control-blurred': {
			return blurred(state, event.value, context);
		}
		case 'control-settled': {
			return settled(state, event, context);
		}
		case 'control-value-observed': {
			if (state.control.kind === 'none' || state.control.source !== event.source) return stay(state);
			if (brnFieldValuesEqual(state.seen, event.value)) return stay(state);
			return valueChanged(state, { type: 'control-value-changed', value: event.value, filled: event.filled }, context);
		}
		case 'control-value-dismissed': {
			return brnFieldValuesEqual(state.seen, event.value) ? stay(state) : moved({ ...state, seen: event.value });
		}
		case 'control-value-changed': {
			return valueChanged(state, event, context);
		}
		case 'control-committed': {
			if (state.source.kind === 'forms') return stay(state);
			if (!event.deferred) return brnFieldCommitted({ ...state, touched: true }, event.value, false, context);
			return moved({ ...brnFieldInterrupted(state), kind: 'committing', touched: true }, [
				...brnFieldTimerCanceled(state),
				{ type: 'await-submit' },
			]);
		}
		case 'form-submitted': {
			if (state.source.kind === 'forms') return brnFieldFormsStep(state, event);
			return brnFieldCommitted({ ...state, submitted: true, markedDirty: true }, event.value, false, context);
		}
		case 'form-reset': {
			return moved(
				{
					...brnFieldInterrupted(state),
					touched: false,
					dirty: false,
					filled: event.filled,
					submitted: false,
					revealed: false,
					markedDirty: false,
					validity: { kind: 'unchecked' },
					value: event.value,
					seen: event.value,
					initialValue: { kind: 'captured', value: event.value },
					custom: { kind: 'none' },
				},
				[...brnFieldTimerCanceled(state), ...brnFieldCustomRestored(state)],
			);
		}
		case 'validation-requested': {
			if (state.source.kind === 'forms') return brnFieldFormsStep(state, event);
			return brnFieldCommitted({ ...state, markedDirty: true }, event.value, false, context);
		}
		case 'forms-observed':
		case 'forms-released': {
			return brnFieldFormsStep(state, event);
		}
		case 'wait-elapsed': {
			return waited(state, event.value, context);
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
		case 'committing':
		case 'validating': {
			return live(state, event, context);
		}
		case 'destroyed': {
			return stay(state);
		}
	}
}
