import {
	brnInitialFormControlState,
	type BrnFormControlContext,
	type BrnFormControlEvent,
	type BrnFormControlState,
} from './brn-form-control-model';
import { nextBrnFormControlState } from './brn-form-control-steps';
import { brnFormControlDisabled, brnFormControlFocused } from './brn-form-control-views';

export type TestState = BrnFormControlState<boolean, string, string>;
export type TestEvent = BrnFormControlEvent<boolean, string, string, string>;

export const context: BrnFormControlContext<boolean> = { equal: (a, b) => a === b };

export const CHANGE_LISTENER = 'onChange';
export const TOUCH_LISTENER = 'onTouched';
export const LABEL = 'label-1';
export const PENDING_ID = 1;
const STALE_ID = 7;

const configuring: TestState = brnInitialFormControlState(false);
export const ready: TestState = { ...configuring, kind: 'ready' };

export const starts = {
	configuring,
	ready,
	'ready/controlled': { ...ready, mode: 'controlled' },
	'ready/bound': { ...ready, changeListener: CHANGE_LISTENER, touchListener: TOUCH_LISTENER },
	'ready/disabled': { ...ready, disabledByInput: true },
	'ready/readonly': { ...ready, readonly: true },
	'ready/focused': { ...ready, focus: { kind: 'focused', visible: true } },
	'ready/pending': { ...ready, proposals: PENDING_ID, pending: { kind: 'proposed', id: PENDING_ID, value: true } },
	'ready/labelled': { ...ready, labelId: LABEL },
	destroyed: { ...ready, kind: 'destroyed' },
} satisfies Record<string, TestState>;

export type Row = keyof typeof starts;

export const columns = {
	'value-input-changed': { type: 'value-input-changed', value: true },
	'value-input-changed/same': { type: 'value-input-changed', value: false },
	'value-input-changed/undefined': { type: 'value-input-changed', value: undefined },
	'default-value-input-changed': { type: 'default-value-input-changed', value: true },
	'disabled-input-changed': { type: 'disabled-input-changed', disabled: true },
	'disabled-input-changed/off': { type: 'disabled-input-changed', disabled: false },
	'readonly-input-changed': { type: 'readonly-input-changed', readonly: true },
	'readonly-input-changed/off': { type: 'readonly-input-changed', readonly: false },
	'id-input-changed': { type: 'id-input-changed' },
	initialised: { type: 'initialised' },
	rendered: { type: 'rendered' },
	'label-resolved': { type: 'label-resolved', labelId: LABEL },
	'label-resolved/none': { type: 'label-resolved', labelId: null },
	'form-value-written': { type: 'form-value-written', value: true },
	'form-disabled-changed': { type: 'form-disabled-changed', disabled: true },
	'form-disabled-changed/off': { type: 'form-disabled-changed', disabled: false },
	'form-change-registered': { type: 'form-change-registered', listener: CHANGE_LISTENER },
	'form-touch-registered': { type: 'form-touch-registered', listener: TOUCH_LISTENER },
	'change-proposed': { type: 'change-proposed', value: true, cause: 'click' },
	'change-proposed/same': { type: 'change-proposed', value: false, cause: null },
	'change-canceled': { type: 'change-canceled', id: PENDING_ID },
	'change-canceled/stale': { type: 'change-canceled', id: STALE_ID },
	'change-announced': { type: 'change-announced', id: PENDING_ID },
	'change-announced/stale': { type: 'change-announced', id: STALE_ID },
	'program-value-set': { type: 'program-value-set', value: true },
	focused: { type: 'focused', visible: true },
	'focused/pointer': { type: 'focused', visible: false },
	blurred: { type: 'blurred' },
	destroyed: { type: 'destroyed' },
} satisfies Record<string, TestEvent>;

export type ColumnName = keyof typeof columns;

export function rowOf(state: TestState): string {
	switch (state.kind) {
		case 'configuring':
		case 'destroyed': {
			return state.kind;
		}
		case 'ready': {
			if (state.mode === 'controlled') return 'ready/controlled';
			if (state.changeListener !== null) return 'ready/bound';
			if (brnFormControlDisabled(state)) return 'ready/disabled';
			if (state.readonly) return 'ready/readonly';
			if (brnFormControlFocused(state)) return 'ready/focused';
			if (state.pending.kind === 'proposed') return 'ready/pending';
			if (state.labelId !== null) return 'ready/labelled';
			return 'ready';
		}
	}
}

function changes(before: TestState, after: TestState): Record<string, unknown> {
	const keys = Object.keys(after) as (keyof TestState)[];
	return Object.fromEntries(
		keys.flatMap((key) => (JSON.stringify(before[key]) === JSON.stringify(after[key]) ? [] : [[key, after[key]]])),
	);
}

export function outcomeOf(row: Row, column: ColumnName): string {
	const before: TestState = starts[row];
	const step = nextBrnFormControlState(before, columns[column] as TestEvent, context);
	return [
		rowOf(step.state),
		step.result.decision,
		JSON.stringify(changes(before, step.state)),
		JSON.stringify(step.commands),
	].join(' | ');
}
