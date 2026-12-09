import type {
	BrnFieldActive,
	BrnFieldCommand,
	BrnFieldContext,
	BrnFieldEvent,
	BrnFieldIdle,
	BrnFieldLive,
	BrnFieldReadPhase,
	BrnFieldResult,
	BrnFieldStep,
	BrnFieldValidating,
} from './brn-field-model';
import { brnFieldChangeTiming, brnFieldValidationOwner } from './brn-field-ownership';
import {
	BRN_FIELD_NO_FLAGS,
	brnFieldCustomInvalid,
	brnFieldFlagsFail,
	brnFieldNativeFlags,
	brnFieldNativeMessages,
	brnFieldOtherErrorFails,
	brnFieldPublished,
} from './brn-field-validity';
import { brnFieldShowsInvalid, brnFieldValidatesOnChange, brnFieldWaitsForSubmit } from './brn-field-views';

type Live<Handle> = BrnFieldLive<Handle>;
type Step<Handle> = BrnFieldStep<Handle>;
type Command<Handle> = BrnFieldCommand<Handle>;
type Read<Handle> = Extract<BrnFieldEvent<Handle>, { readonly type: 'validity-read' }>;
type Returned<Handle> = Extract<BrnFieldEvent<Handle>, { readonly type: 'validator-returned' }>;
type Deferred<Handle> = Extract<BrnFieldEvent<Handle>, { readonly type: 'validator-deferred' }>;

const ACCEPTED: BrnFieldResult = { decision: 'accepted' };
const IGNORED: BrnFieldResult = { decision: 'ignored' };
const EMPTY = '';
const MESSAGE_SEPARATOR = '\n';
const CARRIAGE_RETURN = /\r\n?/g;
const CUSTOM_ERROR = 'customError';

function activeOf<Handle>(state: Live<Handle>): BrnFieldActive<Handle> {
	return {
		name: state.name,
		disabledByInput: state.disabledByInput,
		invalidInput: state.invalidInput,
		touchedInput: state.touchedInput,
		dirtyInput: state.dirtyInput,
		modeInput: state.modeInput,
		showsInput: state.showsInput,
		debounceInput: state.debounceInput,
		fieldsetDisabled: state.fieldsetDisabled,
		formErrors: state.formErrors,
		formTrigger: state.formTrigger,
		touched: state.touched,
		dirty: state.dirty,
		filled: state.filled,
		focused: state.focused,
		reveal: state.reveal,
		required: state.required,
		source: state.source,
		validity: state.validity,
		value: state.value,
		seen: state.seen,
		initialValue: state.initialValue,
		control: state.control,
		forced: state.forced,
		custom: state.custom,
		blur: state.blur,
		commits: state.commits,
	};
}

export function brnFieldIdleOf<Handle>(state: Live<Handle>): BrnFieldIdle<Handle> {
	switch (state.kind) {
		case 'idle': {
			return state;
		}
		case 'debouncing':
		case 'committing':
		case 'validating': {
			return { kind: 'idle', ...activeOf(state) };
		}
	}
}

export function brnFieldTimerCanceled<Handle>(state: Live<Handle>): readonly Command<Handle>[] {
	switch (state.kind) {
		case 'debouncing': {
			return [{ type: 'cancel-timer' }];
		}
		case 'committing': {
			return [{ type: 'cancel-submit-wait' }];
		}
		case 'idle':
		case 'validating': {
			return [];
		}
	}
}

export function brnFieldInterrupted<Handle>(state: Live<Handle>): BrnFieldIdle<Handle> {
	return { ...brnFieldIdleOf(state), commits: state.commits + 1 };
}

export function brnFieldCustomRestored<Handle>(state: Live<Handle>): readonly Command<Handle>[] {
	switch (state.custom.kind) {
		case 'none': {
			return [];
		}
		case 'installed': {
			const { message, displaced, target } = state.custom;
			return [{ type: 'restore-custom-validity', message, displaced, target, control: state.control }];
		}
	}
}

function reading<Handle>(
	state: BrnFieldIdle<Handle>,
	value: unknown,
	phase: BrnFieldReadPhase,
	before: readonly Command<Handle>[],
): Step<Handle> {
	return {
		state,
		commands: [...before, { type: 'read-validity', id: state.commits, value, phase, control: state.control }],
		result: ACCEPTED,
	};
}

export function brnFieldCommitted<Handle>(
	state: Live<Handle>,
	value: unknown,
	revalidate: boolean,
	context: BrnFieldContext,
): Step<Handle> {
	const interrupted = brnFieldInterrupted(state);
	const canceled = brnFieldTimerCanceled(state);
	switch (brnFieldValidationOwner(state, context).kind) {
		case 'forms':
		case 'none': {
			return { state: interrupted, commands: canceled, result: ACCEPTED };
		}
		case 'native': {
			return nativeCommitted(state, interrupted, canceled, value, revalidate, context);
		}
	}
}

function nativeCommitted<Handle>(
	state: Live<Handle>,
	interrupted: BrnFieldIdle<Handle>,
	canceled: readonly Command<Handle>[],
	value: unknown,
	revalidate: boolean,
	context: BrnFieldContext,
): Step<Handle> {
	if (revalidate) {
		if (!brnFieldShowsInvalid(state, context)) return { state: interrupted, commands: canceled, result: ACCEPTED };
		return reading(interrupted, value, 'revalidate', canceled);
	}
	return reading({ ...interrupted, custom: { kind: 'none' } }, value, 'commit', [
		...canceled,
		...brnFieldCustomRestored(state),
	]);
}

export function brnFieldChanged<Handle>(state: Live<Handle>, value: unknown, context: BrnFieldContext): Step<Handle> {
	const timing = brnFieldChangeTiming(state, value, context);
	switch (timing.kind) {
		case 'debounce': {
			return {
				state: { ...brnFieldInterrupted(state), kind: 'debouncing', awaited: value },
				commands: [...brnFieldTimerCanceled(state), { type: 'start-timer', duration: timing.duration }],
				result: ACCEPTED,
			};
		}
		case 'commit-now': {
			return brnFieldCommitted(state, value, false, context);
		}
		case 'revalidate': {
			return brnFieldCommitted(state, value, true, context);
		}
	}
}

function validating<Handle>(state: BrnFieldIdle<Handle>, value: unknown, context: BrnFieldContext): Step<Handle> {
	const keepsCustom = state.validity.kind === 'invalid' && state.validity.flags.customError;
	const next: BrnFieldValidating<Handle> = {
		...state,
		kind: 'validating',
		id: state.commits,
		candidate: value,
		deferred: false,
		shown: keepsCustom && !brnFieldWaitsForSubmit(state, context) ? 'previous' : 'pending',
	};
	return {
		state: next,
		commands: [{ type: 'run-validator', id: state.commits, value, control: state.control }],
		result: ACCEPTED,
	};
}

export function brnFieldValidityRead<Handle>(
	state: Live<Handle>,
	event: Read<Handle>,
	context: BrnFieldContext,
): Step<Handle> {
	if (state.kind !== 'idle' || event.id !== state.commits) return { state, commands: [], result: IGNORED };
	const { native } = event;
	switch (event.phase) {
		case 'revalidate': {
			if (!native.present) return { state, commands: [], result: IGNORED };
			if (!native.flags.valueMissing) {
				return reading({ ...state, custom: { kind: 'none' } }, event.value, 'resolved', brnFieldCustomRestored(state));
			}
			if (brnFieldOtherErrorFails(native.flags, CUSTOM_ERROR)) return { state, commands: [], result: IGNORED };
			return reading({ ...state, custom: { kind: 'none' } }, event.value, 'commit', brnFieldCustomRestored(state));
		}
		case 'resolved': {
			const foreign = native.present && native.flags.customError ? brnFieldNativeMessages(native) : [];
			return {
				state: {
					...state,
					value: event.value,
					validity: foreign.length > 0 ? brnFieldCustomInvalid(BRN_FIELD_NO_FLAGS, foreign) : { kind: 'valid' },
				},
				commands: [],
				result: ACCEPTED,
			};
		}
		case 'commit': {
			const flags = brnFieldNativeFlags(native, state.required);
			const messages = brnFieldNativeMessages(native);
			if (messages.length === 0 || brnFieldValidatesOnChange(state, context))
				return validating(state, event.value, context);
			return {
				state: { ...state, value: event.value, validity: brnFieldPublished(flags, messages) },
				commands: [],
				result: ACCEPTED,
			};
		}
	}
}

export function brnFieldValidatorDeferred<Handle>(state: Live<Handle>, event: Deferred<Handle>): Step<Handle> {
	if (state.kind !== 'validating' || event.id !== state.id || state.deferred) {
		return { state, commands: [], result: IGNORED };
	}
	const flags = brnFieldNativeFlags(event.native, state.required);
	if (!brnFieldFlagsFail(flags) && state.shown === 'previous') {
		return { state: { ...state, deferred: true }, commands: [], result: ACCEPTED };
	}
	return {
		state: {
			...state,
			deferred: true,
			value: state.candidate,
			validity: brnFieldFlagsFail(flags)
				? brnFieldPublished(flags, brnFieldNativeMessages(event.native))
				: { kind: 'pending' },
		},
		commands: [],
		result: ACCEPTED,
	};
}

export function brnFieldValidatorReturned<Handle>(state: Live<Handle>, event: Returned<Handle>): Step<Handle> {
	if (state.kind !== 'validating' || event.id !== state.id) return { state, commands: [], result: IGNORED };
	const idle = { ...brnFieldIdleOf(state), value: state.candidate };
	const flags = brnFieldNativeFlags(event.native, state.required);
	if (event.errors.length === 0) {
		return {
			state: { ...idle, validity: brnFieldPublished(flags, brnFieldNativeMessages(event.native)) },
			commands: [],
			result: ACCEPTED,
		};
	}
	if (!event.native.present) {
		return {
			state: { ...idle, validity: brnFieldCustomInvalid(flags, event.errors) },
			commands: [],
			result: ACCEPTED,
		};
	}
	const message = event.errors.join(MESSAGE_SEPARATOR).replace(CARRIAGE_RETURN, MESSAGE_SEPARATOR);
	return {
		state: {
			...idle,
			validity: brnFieldCustomInvalid(flags, event.errors),
			custom: {
				kind: 'installed',
				message,
				displaced: flags.customError ? event.native.message : EMPTY,
				target: event.native.target,
			},
		},
		commands: [{ type: 'set-custom-validity', message, target: event.native.target, control: state.control }],
		result: ACCEPTED,
	};
}
