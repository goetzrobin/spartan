import {
	BRN_DATE_PICKER_NO_REQUEST,
	type BrnDatePickerRequest,
	type BrnDatePickerTextCommand,
	type BrnDatePickerTextState,
	type BrnDatePickerTextStep,
} from './brn-date-picker-text-model';

type LeftState = Extract<BrnDatePickerTextState, { kind: 'proposing' | 'awaiting-owner' | 'rejected' }>;

export function brnDatePickerIgnored<Value, Cause>(state: BrnDatePickerTextState): BrnDatePickerTextStep<Value, Cause> {
	return { state, commands: [], result: { decision: 'ignored', request: BRN_DATE_PICKER_NO_REQUEST } };
}

export function brnDatePickerAccepted<Value, Cause>(
	state: BrnDatePickerTextState,
	commands: readonly BrnDatePickerTextCommand<Value, Cause>[] = [],
	request: BrnDatePickerRequest = BRN_DATE_PICKER_NO_REQUEST,
): BrnDatePickerTextStep<Value, Cause> {
	return { state, commands, result: { decision: 'accepted', request } };
}

export function brnDatePickerAwaited<Value, Cause>(
	text: string,
	focused: boolean,
): BrnDatePickerTextStep<Value, Cause> {
	return brnDatePickerAccepted({ kind: 'awaiting-owner', text, focused }, [{ type: 'await-owner' }]);
}

function resting(focused: boolean): BrnDatePickerTextState {
	return focused ? { kind: 'focused' } : { kind: 'showing' };
}

function answered<Value>(state: LeftState, value: Value | null): BrnDatePickerTextState {
	return value === null && state.text !== ''
		? { kind: 'rejected', text: state.text, focused: state.focused }
		: resting(state.focused);
}

export function brnDatePickerReplaced(state: BrnDatePickerTextState): BrnDatePickerTextState {
	switch (state.kind) {
		case 'showing':
		case 'focused': {
			return state;
		}
		case 'proposing':
		case 'awaiting-owner':
		case 'rejected': {
			return resting(state.focused);
		}
		case 'editing': {
			return { kind: 'focused' };
		}
	}
}

export function brnDatePickerSettled<Value, Cause>(
	state: BrnDatePickerTextState,
	value: Value | null,
	taken: boolean,
): BrnDatePickerTextStep<Value, Cause> {
	switch (state.kind) {
		case 'showing':
		case 'focused':
		case 'editing':
		case 'awaiting-owner':
		case 'rejected': {
			return brnDatePickerIgnored(state);
		}
		case 'proposing': {
			if (taken) return brnDatePickerAwaited(state.text, state.focused);
			return brnDatePickerAccepted(
				state.focused && value !== null ? { kind: 'editing', text: state.text, asked: true } : answered(state, value),
			);
		}
	}
}

export function brnDatePickerRenderPassed<Value, Cause>(
	state: BrnDatePickerTextState,
	value: Value | null,
): BrnDatePickerTextStep<Value, Cause> {
	switch (state.kind) {
		case 'showing':
		case 'focused':
		case 'editing':
		case 'proposing':
		case 'rejected': {
			return brnDatePickerIgnored(state);
		}
		case 'awaiting-owner': {
			return brnDatePickerAccepted(answered(state, value));
		}
	}
}

function valueEmptied<Value, Cause>(state: BrnDatePickerTextState): BrnDatePickerTextStep<Value, Cause> {
	switch (state.kind) {
		case 'showing':
		case 'focused':
		case 'rejected': {
			return brnDatePickerIgnored(state);
		}
		case 'editing': {
			return state.asked ? brnDatePickerAccepted({ ...state, asked: false }) : brnDatePickerIgnored(state);
		}
		case 'proposing':
		case 'awaiting-owner': {
			return brnDatePickerAccepted(answered(state, null));
		}
	}
}

export function brnDatePickerValueChanged<Value, Cause>(
	state: BrnDatePickerTextState,
	value: Value | null,
): BrnDatePickerTextStep<Value, Cause> {
	if (value === null) return valueEmptied(state);
	const next = brnDatePickerReplaced(state);
	return next === state ? brnDatePickerIgnored(state) : brnDatePickerAccepted(next);
}
