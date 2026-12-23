import type {
	BrnFormControlEquality,
	BrnFormControlReady,
	BrnFormControlSettings,
	BrnFormControlStep,
} from './brn-form-control-model';

export type BrnFormControlStart<Value> =
	{ readonly kind: 'empty' } | { readonly kind: 'instead-of-empty'; readonly empty: Value; readonly value: Value };

export const BRN_START_EMPTY: BrnFormControlStart<never> = { kind: 'empty' };

export function brnEmptyAsStart<Value>(value: Value, start: BrnFormControlStart<Value>): Value {
	switch (start.kind) {
		case 'empty': {
			return value;
		}
		case 'instead-of-empty': {
			return Object.is(value, start.empty) ? start.value : value;
		}
	}
}

export function brnSameWithStart<Value>(
	{ equal }: BrnFormControlEquality<Value>,
	start: BrnFormControlStart<Value>,
): BrnFormControlEquality<Value> {
	return { equal: (a, b) => equal(brnEmptyAsStart(a, start), brnEmptyAsStart(b, start)) };
}

function givenBySomeone<Value, Change, Touch>(settings: BrnFormControlSettings<Value, Change, Touch>): boolean {
	if (settings.formWrite.kind === 'seen') return true;
	switch (settings.owner.kind) {
		case 'self':
		case 'form': {
			return false;
		}
		case 'input':
		case 'input-and-form': {
			return true;
		}
	}
}

export function brnStartValue<Value, Change, Touch>(
	settings: BrnFormControlSettings<Value, Change, Touch>,
	start: BrnFormControlStart<Value>,
): Value {
	return givenBySomeone(settings) ? settings.value : brnEmptyAsStart(settings.value, start);
}

export function brnStartChanged<Value, Cause, Change, Touch>(
	state: BrnFormControlReady<Value, Cause, Change, Touch>,
	start: BrnFormControlStart<Value>,
): BrnFormControlStep<Value, Cause, Change, Touch> {
	const value = brnStartValue(state, start);
	const initialValue = brnStartValue({ ...state, value: state.initialValue }, start);
	if (Object.is(value, state.value) && Object.is(initialValue, state.initialValue)) {
		return { state, commands: [], result: { decision: 'ignored' } };
	}
	return { state: { ...state, value, initialValue }, commands: [], result: { decision: 'accepted' } };
}
